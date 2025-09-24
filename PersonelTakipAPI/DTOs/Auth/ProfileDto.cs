namespace PersonelTakipAPI.DTOs.Auth
{
    public class ProfileDto
    {
       
        public string FullName { get; set; } = default!;
        public string Email { get; set; } = default!;
        public string[] Roles { get; set; } = System.Array.Empty<string>();

        public string? Unit { get; set; } // opsiyonel: kullanıcı birimini de dön
    }
}
