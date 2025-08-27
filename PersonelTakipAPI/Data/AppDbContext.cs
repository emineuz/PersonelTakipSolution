using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using PersonelTakipAPI.Domain;

namespace PersonelTakipAPI.Data
{
    // AppUser string key kullanıyor (IdentityUser) ⇒ IdentityRole da string
    public class AppDbContext : IdentityDbContext<AppUser, IdentityRole, string>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<WorkItem> WorkItems => Set<WorkItem>();

        protected override void OnModelCreating(ModelBuilder b)
        {
            base.OnModelCreating(b); // ← AspNetUsers, AspNetRoles, ... tablolarını ekler
            // ekstra config'lerin varsa burada
        }
    }
}
