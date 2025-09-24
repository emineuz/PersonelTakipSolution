using Microsoft.AspNetCore.Identity;

namespace PersonelTakipAPI.Domain
{
    public class AppUser : IdentityUser
    {
       

        public string? FullName { get; set; }
        public UnitType? Unit { get; set; }
        public bool IsDeleted { get; set; } = false;
    }
}
