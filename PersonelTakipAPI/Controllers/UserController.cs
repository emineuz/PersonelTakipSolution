using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonelTakipAPI.Domain;
using PersonelTakipAPI.DTOs.Users;

namespace PersonelTakipAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class UserController : ControllerBase
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ILogger<UserController> _logger;

        public UserController(UserManager<AppUser> userManager, ILogger<UserController> logger)
        {
            _userManager = userManager;
            _logger = logger;
        }
        [HttpGet]
        public async Task<IActionResult> Get([FromQuery] string? query, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var usersQ = _userManager.Users.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(query))
                usersQ = usersQ.Where(u => u.Email!.Contains(query) || u.FullName.Contains(query));

            var total = await usersQ.CountAsync();
            var users = await usersQ.OrderByDescending(u => u.Id)
                                    .Skip((page - 1) * pageSize)
                                    .Take(pageSize)
                                    .ToListAsync();

            var items = new List<UserListItemDto>();
            foreach (var u in users)
            {
                var roles = await _userManager.GetRolesAsync(u); // ✔️ Rolü buradan al
                items.Add(new UserListItemDto
                {
                    Id = u.Id,
                    Email = u.Email!,
                    FullName = u.FullName!,
                    Unit = u.Unit?.ToString(),
                    IsActive = !u.LockoutEnabled || (u.LockoutEnd == null || u.LockoutEnd <= DateTimeOffset.UtcNow),
                    Role = roles.FirstOrDefault() ?? "Employee"
                });
            }

            return Ok(new { items, page, pageSize, totalCount = total });
        }

        // POST /api/User
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] UserCreateDto dto)
        {
            _logger.LogInformation("Create dto raw Email={Email} FullName={FullName}", dto.Email, dto.FullName);

            // 1) ModelState doğrulaması (DataAnnotations çalışsın)
            if (!ModelState.IsValid)
            {
                var errs = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(new { errors = errs });
            }

            // 2) Normalize
            var email = dto.Email?.Trim().ToLowerInvariant();
            var fullName = dto.FullName?.Trim();

            if (string.IsNullOrWhiteSpace(email))
                return BadRequest(new { errors = new[] { "Email boş olamaz." } });
            if (string.IsNullOrWhiteSpace(fullName))
                return BadRequest(new { errors = new[] { "Ad soyad boş olamaz." } });

            // 3) Çakışan email kontrolü
            var existing = await _userManager.FindByEmailAsync(email);
            if (existing != null)
                return Conflict(new { message = "Email already exists." });

            // 4) Kullanıcı oluştur — UserName = Email
            var user = new AppUser
            {
                UserName = email,     // 🔑 ayrı username istemiyoruz
                Email = email,
                FullName = fullName,
                Unit = ParseUnit(dto.Unit),
                EmailConfirmed = true
            };

            var createRes = await _userManager.CreateAsync(user, dto.Password);
            if (!createRes.Succeeded)
            {
                _logger.LogWarning("CreateUser failed: {Errors}",
                    string.Join(" | ", createRes.Errors.Select(e => e.Description)));
                return BadRequest(new { errors = createRes.Errors.Select(e => e.Description) });
            }

            // 5) Rol ata (varsayılan Employee)
            var role = string.IsNullOrWhiteSpace(dto.Role) ? "Employee" : dto.Role;
            if (!await _userManager.IsInRoleAsync(user, role))
            {
                var roleRes = await _userManager.AddToRoleAsync(user, role);
                if (!roleRes.Succeeded)
                    return BadRequest(new { errors = roleRes.Errors.Select(e => e.Description) });
            }

            // 6) 201 Created
            return CreatedAtAction(nameof(GetById), new { id = user.Id }, new { user.Id });
        }


        // GET /api/User/{id}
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

        // PUT /api/User/{id}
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
                u.LockoutEnd = DateTimeOffset.MaxValue;
            }
            else
            {
                u.LockoutEnabled = false;
                u.LockoutEnd = null;
            }

            var updateRes = await _userManager.UpdateAsync(u);
            if (!updateRes.Succeeded)
                return BadRequest(new { errors = updateRes.Errors });

            // Rol güncelle
            var roles = await _userManager.GetRolesAsync(u);
            var currentRole = roles.FirstOrDefault();
            if (currentRole != dto.Role)
            {
                if (currentRole != null)
                    await _userManager.RemoveFromRoleAsync(u, currentRole);
                await _userManager.AddToRoleAsync(u, dto.Role);
            }

            // Şifre yenile (opsiyonel)
            if (!string.IsNullOrWhiteSpace(dto.NewPassword))
            {
                var token = await _userManager.GeneratePasswordResetTokenAsync(u);
                var passRes = await _userManager.ResetPasswordAsync(u, token, dto.NewPassword);
                if (!passRes.Succeeded)
                    return BadRequest(new { errors = passRes.Errors });
            }

            return NoContent();
        }

        // DELETE /api/User/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var u = await _userManager.FindByIdAsync(id);
            if (u == null) return NotFound();

            var res = await _userManager.DeleteAsync(u);
            if (!res.Succeeded)
                return BadRequest(new { errors = res.Errors });

            return NoContent();
        }

        private static UnitType? ParseUnit(string? unit)
        {
            if (string.IsNullOrWhiteSpace(unit))
                return null;

            return Enum.TryParse<UnitType>(unit, true, out var parsed) ? parsed : null;
        }
    }
}
