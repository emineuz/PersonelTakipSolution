using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonelTakipAPI.Data;   // AppDbContext için
using PersonelTakipAPI.DTOs.Work;
using System.Security.Claims;
using PersonelTakipAPI.Domain; // UnitType için



namespace PersonelTakipAPI.Controllers
{

   

    [ApiController]
    [Route("api/[controller]")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    public class WorkController : ControllerBase
    {
        private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);
        public record CreateWorkItemDto(string Title);
        private readonly AppDbContext _db;
        public WorkController(AppDbContext db) { _db = db; }
        public record UpdateWorkItemDto(string Title);
        
        [HttpGet]
        public async Task<IActionResult> List([FromQuery] UnitType? unit,
    [FromQuery] bool onlyMine = false,
    [FromQuery] string status = "all",
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10)
        {
            if (page < 1) page = 1;
            if (pageSize is < 1 or > 100) pageSize = 10;

            IQueryable<WorkItem> q = _db.WorkItems.AsNoTracking();

            if (unit.HasValue) q = q.Where(w => w.Unit == unit.Value);

            if (onlyMine)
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

            return Ok(new { total, page, pageSize, items });
        }

        [HttpGet("active")]
        public async Task<IActionResult> ListActive([FromQuery] UnitType? unit, [FromQuery] bool onlyMine = false)
        {
            {
                var q = _db.WorkItems.Where(w => !w.IsCompleted).AsNoTracking();

                if (unit.HasValue) q = q.Where(w => w.Unit == unit.Value);
                if (onlyMine)
                {
                    var uid = CurrentUserId;
                    if (uid is null) return Unauthorized();
                    q = q.Where(w => w.AssignedUserId == uid);
                }

                var items = await q
                    .OrderByDescending(w => w.CreatedAt)
                    .Select(w => new WorkDto(w.Id, w.Title, w.IsCompleted, w.CreatedAt, w.AssignedUserId, w.Unit))
                    .ToListAsync();

                return Ok(items);
            }
        }


        [HttpGet("{id:int}")]   
        public async Task<IActionResult> GetById(int id)
        {
            var e = await _db.WorkItems.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return NotFound();
            return Ok(new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit));
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateWorkItemDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title)) return BadRequest("Title zorunludur.");

            var e = new Domain.WorkItem { Title = dto.Title.Trim(), IsCompleted = false };
            _db.WorkItems.Add(e);
            await _db.SaveChangesAsync();

            var outDto = new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit);
            return CreatedAtAction(nameof(GetById), new { id = e.Id }, outDto); // ← BURAYA
        }


        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateWorkItemDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                return BadRequest("Title zorunludur.");

            var e = await _db.WorkItems.FindAsync(id);
            if (e is null) return NotFound();

            e.Title = dto.Title.Trim();
            await _db.SaveChangesAsync();

            return Ok(new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit));

        }
        
        [Authorize]
        [HttpPatch("{id:int}/toggle")]
        public async Task<IActionResult> Toggle(int id)
        {
            var e = await _db.WorkItems.FindAsync(id);
            if (e is null) return NotFound();
            e.IsCompleted = !e.IsCompleted;
            await _db.SaveChangesAsync();
            return Ok(new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit));
        }
        [Authorize] // Admin olmasına gerek yok
        [HttpPatch("{id:int}/assign/me")]
        public async Task<IActionResult> AssignMe(int id)
        {
            var uid = CurrentUserId;
            if (uid is null) return Unauthorized();

            var e = await _db.WorkItems.FindAsync(id);
            if (e is null) return NotFound();

            e.AssignedUserId = uid;
            await _db.SaveChangesAsync();

            return Ok(new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit));
        }

        [Authorize]
        [HttpPatch("{id:int}/unassign")]
        public async Task<IActionResult> Unassign(int id)
        {
            var e = await _db.WorkItems.FindAsync(id);
            if (e is null) return NotFound();
            e.AssignedUserId = null;
            await _db.SaveChangesAsync();
            return Ok(new WorkDto(e.Id, e.Title, e.IsCompleted, e.CreatedAt, e.AssignedUserId, e.Unit));
        }




        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]

        public async Task<IActionResult> Delete(int id) 
        {
            var item = await _db.WorkItems.FindAsync(id);
            if (item is null)
                return NotFound();

            _db.WorkItems.Remove(item);
            await _db.SaveChangesAsync();
            return NoContent();

        }











    }
}

