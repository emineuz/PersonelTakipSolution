namespace PersonelTakipAPI.DTOs.Auth
{
    public class ProfileDto
    {
        public string UserName { get; set; } = default!;
        public string FullName { get; set; } = default!;
        public string Email { get; set; } = default!;
        public string[] Roles { get; set; } = System.Array.Empty<string>();
    }
}
