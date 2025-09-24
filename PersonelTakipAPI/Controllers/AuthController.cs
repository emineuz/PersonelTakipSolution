using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using PersonelTakipAPI.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using PersonelTakipAPI.DTOs.Auth;




namespace PersonelTakipAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase 
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly SignInManager<AppUser> _signInManager;
        private readonly IConfiguration _config;

        public AuthController(
            UserManager<AppUser> userManager,
            SignInManager<AppUser> signInManager,
            IConfiguration config)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _config = config;
        }


        public class LoginDto
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }


        [HttpGet("ping")]
        public IActionResult Ping() => Ok("auth ok");


        [HttpGet("profile")]
        [Authorize]
        public async Task<ActionResult<ProfileDto>> Profile()
        {
            var user = await _userManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var roles = await _userManager.GetRolesAsync(user);

            var dto = new ProfileDto
            {
              
                FullName = user.FullName ?? "",
                Email = user.Email ?? "",
                Roles = roles.ToArray(),
                // Eğer DTO'na Unit eklediysen aç:
                Unit = user.Unit?.ToString()   //
            };

            return Ok(dto);
        }


        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest(new { message = "Email ve şifre zorunludur." });

            var user = await _userManager.FindByEmailAsync(dto.Email.Trim().ToLower());
            if (user == null)
                return Unauthorized(new { message = "Kullanıcı bulunamadı." });

            var signIn = await _signInManager.CheckPasswordSignInAsync(user, dto.Password, lockoutOnFailure: true);
            if (!signIn.Succeeded)
                return Unauthorized(new { message = "Geçersiz şifre." });

            var roles = await _userManager.GetRolesAsync(user);
            var token = CreateJwt(user, roles);

            // Frontend’in kolayca normalize edebilmesi için hem roles[] hem role tekil string döndürüyoruz
            return Ok(new
            {
                token,
                roles,
                role = roles.FirstOrDefault()
            });
        }

        [HttpPut("profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
        {
            if (dto == null) return BadRequest(new { message = "Veri bulunamadı." });

            var user = await _userManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            if (!string.IsNullOrWhiteSpace(dto.FullName))
                user.FullName = dto.FullName.Trim();

            // AppUser.Unit bir enum ise:
            if (!string.IsNullOrWhiteSpace(dto.Unit))
            {
                user.Unit = ParseUnit(dto.Unit);
            }
            // Eğer AppUser.Unit string ise şunu kullan:
            // user.Unit = string.IsNullOrWhiteSpace(dto.Unit) ? user.Unit : dto.Unit;

            var res = await _userManager.UpdateAsync(user);
            if (!res.Succeeded)
                return BadRequest(new { errors = res.Errors.Select(e => e.Description) });

            return NoContent();
        }
        [HttpPut("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
        {
            if (dto == null) return BadRequest(new { message = "Veri bulunamadı." });
            if (string.IsNullOrWhiteSpace(dto.CurrentPassword) || string.IsNullOrWhiteSpace(dto.NewPassword))
                return BadRequest(new { message = "Mevcut şifre ve yeni şifre gereklidir." });

            if (!string.IsNullOrEmpty(dto.NewPasswordConfirm) && dto.NewPassword != dto.NewPasswordConfirm)
                return BadRequest(new { message = "Yeni şifre ile tekrarı uyuşmuyor." });

            var user = await _userManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!result.Succeeded)
                return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

            await _signInManager.RefreshSignInAsync(user);
            return NoContent();
        }
        private string CreateJwt(AppUser user, IEnumerable<string> roles)
        {
            var issuer = _config["Jwt:Issuer"];
            var audience = _config["Jwt:Audience"];
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? ""),
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.UserName ?? user.Email ?? "")
            };

            foreach (var r in roles)
            {
                // .NET claim standardı + kısa "role" claim’i
                claims.Add(new Claim(ClaimTypes.Role, r));
                claims.Add(new Claim("role", r));
            }

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: DateTime.UtcNow.AddDays(7),
                signingCredentials: creds);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private static UnitType? ParseUnit(string? unit)
        {
            if (string.IsNullOrWhiteSpace(unit)) return null;
            return Enum.TryParse<UnitType>(unit, true, out var parsed) ? parsed : (UnitType?)null;
        }
    }














}



