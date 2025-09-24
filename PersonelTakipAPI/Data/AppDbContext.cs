using System.Reflection.Emit;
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

        public DbSet<WorkItem> WorkItems { get; set; } = default!;

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            builder.Entity<WorkItem>()
                .HasOne(w => w.AssignedUser)
                .WithMany()
                .HasForeignKey(w => w.AssignedUserId);
        }

    }
}
