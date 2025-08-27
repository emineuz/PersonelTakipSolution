namespace PersonelTakipAPI.DTOs.Users
{
    public class UserCreateDto
    {
        public string Email { get; set; } = default!;
        public string FullName { get; set; } = default!;
        public string? Unit { get; set; }    
        public string Password { get; set; } = default!;
        public string Role { get; set; } = "Employee"; // "Admin" | "Employee"
    }


}

