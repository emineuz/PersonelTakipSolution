namespace PersonelTakipAPI.DTOs.Work
{
    public class WorkCreateDto
    {
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;
        public int Unit { get; set; }                 // UnitType enum ise int değeri gönder
        public string? AssignedUserId { get; set; }   // Admin isterse direkt atar
    }
}
