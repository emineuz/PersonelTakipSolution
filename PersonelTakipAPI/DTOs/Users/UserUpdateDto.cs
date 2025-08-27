namespace PersonelTakipAPI.DTOs.Users
{
    public class UserUpdateDto
    {

        public string FullName { get; set; } = default!;
        public string? Unit { get; set; }
        public bool IsActive { get; set; } = true;     // Lockout/aktiflik için
        public string? NewPassword { get; set; }
        public string Role { get; set; } = "Employee";
    }
}