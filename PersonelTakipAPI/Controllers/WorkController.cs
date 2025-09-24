using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonelTakipAPI.Data;
using PersonelTakipAPI.DTOs.Work;
using PersonelTakipAPI.Domain;           // WorkItem, UnitType
using System.Security.Claims;

namespace PersonelTakipAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    public class WorkController : ControllerBase
    {
        private readonly AppDbContext _db;
        public WorkController(AppDbContext db) { _db = db; }

        private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);
        private bool IsAdmin => User.IsInRole("Admin");

        // ---- DTO'lar ----
        public record CreateWorkItemDto(
            string Title,
            string? Description,
            UnitType? Unit,
            string? AssignedUserId
        );

        public record UpdateWorkItemDto(
            string Title,
            string? Description,
            UnitType? Unit,
            string? AssignedUserId
        );

        public record ToggleDto(bool IsCompleted);

        // ---- LIST ----
        // GET /api/Work?unit=&onlyMine=&status=&page=&pageSize=
        [HttpGet]
        public async Task<IActionResult> List(
            [FromQuery] UnitType? unit,
            [FromQuery] bool onlyMine = false,
            [FromQuery] string status = "all",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            if (page < 1) page = 1;
            if (pageSize is < 1 or > 100) pageSize = 10;

            IQueryable<WorkItem> q = _db.WorkItems.AsNoTracking();

            if (unit.HasValue) q = q.Where(w => w.Unit == unit.Value);

            // Çalışanlar sadece kendi kayıtlarını görür; Admin onlyMine=true derse kendi işlerini filtreler
            if (!IsAdmin || onlyMine)
            {
                var uid = CurrentUserId;
                if (uid is null) return Unauthorized();
                q = q.Where(w => w.AssignedUserId == uid);
            }

            status = status.ToLowerInvariant();
            if (status == "active") q = q.Where(w => !w.IsCompleted);
            else if (status == "completed") q = q.Where(w => w.IsCompleted);

            var total = await q.CountAsync();

            var items = await q
                .OrderByDescending(w => w.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(w => new WorkDto(
                    w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit))
                .ToListAsync();

            // FE "total" bekliyor; eski kodla uyum için totalCount da bırakıldı
            return Ok(new { total, totalCount = total, page, pageSize, items });
        }

        // ---- GET BY ID ----
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var w = await _db.WorkItems.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();
            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- CREATE (Admin) ----
        // POST /api/Work
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateWorkItemDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                return BadRequest("Title zorunludur.");

            // Assigned user varsa varlığını doğrula
            if (!string.IsNullOrWhiteSpace(dto.AssignedUserId))
            {
                var exists = await _db.Users.AsNoTracking().AnyAsync(u => u.Id == dto.AssignedUserId);
                if (!exists) return BadRequest(new { message = "Assigned user not found." });
            }

            var w = new WorkItem
            {
                Title = dto.Title.Trim(),
                Description = dto.Description?.Trim() ?? string.Empty,     // Description kolonunuz not-null ise boş string veriyoruz
                Unit = dto.Unit ?? UnitType.Design,                        // Unit not-null ise varsayılan ver
                AssignedUserId = string.IsNullOrWhiteSpace(dto.AssignedUserId) ? null : dto.AssignedUserId,
                CreatedAt = DateTime.UtcNow,
                IsCompleted = false,
                CompletedAt = null
            };

            _db.WorkItems.Add(w);
            await _db.SaveChangesAsync();

            var outDto = new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit);
            return CreatedAtAction(nameof(GetById), new { id = w.Id }, outDto);
        }

        // ---- UPDATE (Admin) ----
        // PUT /api/Work/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateWorkItemDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                return BadRequest("Title zorunludur.");

            var w = await _db.WorkItems.FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();

            if (!string.IsNullOrWhiteSpace(dto.AssignedUserId))
            {
                var ok = await _db.Users.AsNoTracking().AnyAsync(u => u.Id == dto.AssignedUserId);
                if (!ok) return BadRequest(new { message = "Assigned user not found." });
            }

            w.Title = dto.Title.Trim();
            w.Description = dto.Description?.Trim() ?? w.Description;
            w.Unit = dto.Unit ?? w.Unit;
            w.AssignedUserId = string.IsNullOrWhiteSpace(dto.AssignedUserId) ? null : dto.AssignedUserId;

            await _db.SaveChangesAsync();

            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- COMPLETE (atanan kullanıcı veya Admin) ----
        // PUT /api/Work/{id}/complete
        [HttpPut("{id:int}/complete")]
        public async Task<IActionResult> SetComplete(int id, [FromBody] ToggleDto dto)
        {
            var w = await _db.WorkItems.FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();

            if (!IsAdmin)
            {
                var uid = CurrentUserId;
                if (uid is null) return Unauthorized();
                if (w.AssignedUserId != uid) return Forbid();
            }

            w.IsCompleted = dto.IsCompleted;
            w.CompletedAt = dto.IsCompleted ? DateTime.UtcNow : (DateTime?)null;

            await _db.SaveChangesAsync();
            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- TOGGLE (eski endpoint; yine yetki kontrolü var) ----
        // PATCH /api/Work/{id}/toggle
        [HttpPatch("{id:int}/toggle")]
        public async Task<IActionResult> Toggle(int id)
        {
            var w = await _db.WorkItems.FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();

            if (!IsAdmin)
            {
                var uid = CurrentUserId;
                if (uid is null) return Unauthorized();
                if (w.AssignedUserId != uid) return Forbid();
            }

            w.IsCompleted = !w.IsCompleted;
            w.CompletedAt = w.IsCompleted ? DateTime.UtcNow : (DateTime?)null;

            await _db.SaveChangesAsync();
            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- ASSIGN ME ----
        // PATCH /api/Work/{id}/assign/me
        [HttpPatch("{id:int}/assign/me")]
        public async Task<IActionResult> AssignMe(int id)
        {
            var uid = CurrentUserId;
            if (uid is null) return Unauthorized();

            var w = await _db.WorkItems.FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();

            if (w.AssignedUserId != null && w.AssignedUserId != uid && !IsAdmin)
                return Forbid();

            w.AssignedUserId = uid;
            await _db.SaveChangesAsync();

            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- UNASSIGN ----
        // PATCH /api/Work/{id}/unassign
        [HttpPatch("{id:int}/unassign")]
        public async Task<IActionResult> Unassign(int id)
        {
            var w = await _db.WorkItems.FirstOrDefaultAsync(x => x.Id == id);
            if (w is null) return NotFound();

            var uid = CurrentUserId;
            if (!IsAdmin && (uid is null || w.AssignedUserId != uid))
                return Forbid();

            w.AssignedUserId = null;
            await _db.SaveChangesAsync();

            return Ok(new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit));
        }

        // ---- DELETE (Admin) ----
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var w = await _db.WorkItems.FindAsync(id);
            if (w is null) return NotFound();

            _db.WorkItems.Remove(w);
            await _db.SaveChangesAsync();
            return NoContent();
        }
    }
}
