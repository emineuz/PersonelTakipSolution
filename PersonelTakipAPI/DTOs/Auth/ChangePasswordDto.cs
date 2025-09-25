namespace PersonelTakipAPI.DTOs.Auth
{
    public class ChangePasswordDto
    {
        public string CurrentPassword { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
        public string? NewPasswordConfirm { get; set; } // frontend'de kontrol edeceğim
    }
}
