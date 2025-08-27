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

        private readonly UserManager<AppUser> _um;
        private readonly IConfiguration _cfg;

        public AuthController(UserManager<AppUser> um, IConfiguration cfg)
        {   
            _um = um;
            _cfg = cfg;
        }

        public record LoginDto(string Email, string Password);
        
        [HttpGet("ping")]
        public IActionResult Ping() => Ok("auth ok");


        [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
        [HttpGet("profile")]
        public IActionResult Profile()
        {
            var dto = new ProfileDto
            {
                UserName = User.Identity?.Name ?? "unknown",
                FullName = User.FindFirstValue("full_name")        // yoksa sabit verebilirsin
                        ?? User.Identity?.Name ?? "unknown",
                Email = User.FindFirstValue(ClaimTypes.Email) ?? "unknown@example.com",
                Roles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToArray()
            };

            // DİKKAT: Ok(dto) — boş Ok() veya NoContent() değil!
            return Ok(dto);
        }


        [AllowAnonymous]
        [HttpPost("login")] 
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {

            var user = await _um.FindByEmailAsync(dto.Email); //KULLANICIYI EMAİLİNE GÖRE BUL
            if (user == null)
                return Unauthorized();

            var passwordOK = await _um.CheckPasswordAsync(user, dto.Password); //ŞİFREYİ KONTROL ET
            if (!passwordOK)
                return Unauthorized();


            var roles = await _um.GetRolesAsync(user); // kullanıcı rollerini al

            var claims = new List<Claim>
            {
                 new(ClaimTypes.NameIdentifier, user.Id),
                 new(ClaimTypes.Name, user.UserName ?? ""),
                 new(ClaimTypes.Email, user.Email ?? "")
            };
            // Rolleri claim olarak ekle

            claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));

            // appsettings.json -> Jwt bölümünden ayarları al

            var issuer = _cfg["Jwt:Issuer"];
            var audience = _cfg["Jwt:Audience"];
            var keyText = _cfg["Jwt:Key"];

            if (string.IsNullOrWhiteSpace(keyText))
                return StatusCode(500, "JWT Key eksik (appsettings.json -> Jwt:Key).");

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyText));
            // key'İ stringden byte[]e çevir


            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256); // imzalama kimlik bilgilerini oluştur(hangi anahtar hangi algoritma)


            // token oluşturuldu
            var token = new JwtSecurityToken(
                 issuer: issuer,
                 audience: audience,
                 claims: claims,
                 expires: DateTime.UtcNow.AddHours(8),
                 signingCredentials: creds); //hangi anahtar/algoritma ile imzalanacak, claimler, ne zaman bitecek vs.

            // Token nesnesini string formata çevir
            var tokenStr = new JwtSecurityTokenHandler().WriteToken(token); //WriteToken → eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... gibi tek satırlık JWT üretir.


            // Client'a döndüğümüz yanıt (token + biraz kullanıcı bilgisi)
            return Ok(new
            {
                token = tokenStr,
                user = new { user.FullName, user.Email, roles }
            });













        }

    }
}
