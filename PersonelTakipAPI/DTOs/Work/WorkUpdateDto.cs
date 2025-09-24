namespace PersonelTakipAPI.DTOs.Work
{
    public class WorkUpdateDto
    {
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;
        public int Unit { get; set; }
        public string? AssignedUserId { get; set; }   // yeniden atama
    }
}
