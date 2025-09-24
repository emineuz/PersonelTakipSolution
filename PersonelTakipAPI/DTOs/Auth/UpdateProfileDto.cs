namespace PersonelTakipAPI.DTOs.Auth
{
    public class UpdateProfileDto
    {
        public string FullName { get; set; } = string.Empty;
        public string? Unit { get; set; } // "Frontend", "Backend", "Test" gibi
    }
}
