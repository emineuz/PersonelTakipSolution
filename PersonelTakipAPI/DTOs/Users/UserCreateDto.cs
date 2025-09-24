using System.ComponentModel.DataAnnotations;

public class UserCreateDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = null!;

    [Required]
    public string FullName { get; set; } = null!;

    public string? Unit { get; set; }

    [Required]
    public string Password { get; set; } = null!;

    public string Role { get; set; } = "Employee";
}
