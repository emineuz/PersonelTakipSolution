using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonelTakipAPI.Domain;
using PersonelTakipAPI.DTOs.Users;
using System.Security.Claims;


namespace PersonelTakipAPI.Controllers
{

    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class UserController : ControllerBase
    {
        private readonly UserManager<AppUser> _userManager;

        public UserController(UserManager<AppUser> userManager)
        {
            _userManager = userManager;
        }
        [HttpGet] 
        //tüm kullanıcıları listele
        public async Task<IActionResult> Get([FromQuery] string? query, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var usersQ = _userManager.Users.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(query))
                usersQ = usersQ.Where(u => u.Email!.Contains(query) || u.FullName.Contains(query));

            var total = await usersQ.CountAsync();
            var users = await usersQ.OrderByDescending(u => u.Id)
                .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

            var items = new List<UserListItemDto>();
            foreach (var u in users)
            {
                var roles = await _userManager.GetRolesAsync(u);
                items.Add(new UserListItemDto
                {
                    Id = u.Id,
                    Email = u.Email!,
                    FullName = u.FullName,
                    Unit = u.Unit?.ToString(),
                    IsActive = !u.LockoutEnabled || (u.LockoutEnd == null || u.LockoutEnd <= DateTimeOffset.UtcNow),
                    Role = roles.FirstOrDefault() ?? "Employee"
                });
            }

            return Ok(new { items, page, pageSize, totalCount = total });
        }
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] UserCreateDto dto)
        {
            var existing = await _userManager.FindByEmailAsync(dto.Email);
            if (existing != null) return Conflict(new { message = "Email already exists." });

            var user = new AppUser
            {
                UserName = dto.Email,
                Email = dto.Email,
                FullName = dto.FullName,
                Unit = ParseUnit(dto.Unit)
            };

            var createRes = await _userManager.CreateAsync(user, dto.Password);
            if (!createRes.Succeeded) return BadRequest(new { errors = createRes.Errors });

            // Rol ata (yoksa Employee varsayılanı kullan)
            var role = string.IsNullOrWhiteSpace(dto.Role) ? "Employee" : dto.Role;
            if (!await _userManager.IsInRoleAsync(user, role))
                await _userManager.AddToRoleAsync(user, role);

            return CreatedAtAction(nameof(GetById), new { id = user.Id }, new { user.Id });
        }
        // GET /api/Users/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var u = await _userManager.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (u == null) return NotFound();

            var roles = await _userManager.GetRolesAsync(u);
            return Ok(new UserListItemDto
            {
                Id = u.Id,
                Email = u.Email!,
                FullName = u.FullName,
                Unit = u.Unit?.ToString(),
                IsActive = !u.LockoutEnabled || (u.LockoutEnd == null || u.LockoutEnd <= DateTimeOffset.UtcNow),
                Role = roles.FirstOrDefault() ?? "Employee"
            });
        }
        // PUT /api/Users/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] UserUpdateDto dto)
        {
            var u = await _userManager.FindByIdAsync(id);
            if (u == null) return NotFound();

            u.FullName = dto.FullName;
            u.Unit = ParseUnit(dto.Unit);

            // Aktif/Pasif (lock)
            if (!dto.IsActive)
            {
                u.LockoutEnabled = true;
                u.LockoutEnd = DateTimeOffset.MaxValue; // fiilen pasif
            }
            else
            {
                u.LockoutEnd = null;
                u.LockoutEnabled = false;
            }

            var updateRes = await _userManager.UpdateAsync(u);
            if (!updateRes.Succeeded) return BadRequest(new { errors = updateRes.Errors });

            // Rol güncelle
            var roles = await _userManager.GetRolesAsync(u);
            var currentRole = roles.FirstOrDefault();
            if (currentRole != dto.Role)
            {
                if (currentRole != null) await _userManager.RemoveFromRoleAsync(u, currentRole);
                await _userManager.AddToRoleAsync(u, dto.Role);
            }

            // Şifre yenile (opsiyonel)
            if (!string.IsNullOrWhiteSpace(dto.NewPassword))
            {
                var token = await _userManager.GeneratePasswordResetTokenAsync(u);
                var passRes = await _userManager.ResetPasswordAsync(u, token, dto.NewPassword);
                if (!passRes.Succeeded) return BadRequest(new { errors = passRes.Errors });
            }

            return NoContent();
        }

        // DELETE /api/Users/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var u = await _userManager.FindByIdAsync(id);
            if (u == null) return NotFound();

            var res = await _userManager.DeleteAsync(u);
            if (!res.Succeeded) return BadRequest(new { errors = res.Errors });

            return NoContent();
        }

       

        private static UnitType? ParseUnit(string? unit)
        {
            if (string.IsNullOrWhiteSpace(unit))
                return null;

            if (Enum.TryParse<UnitType>(unit, true, out var parsed))
                return parsed;

            return null;
        }




    }
}
