namespace AtsApi.Models;

// Recebido pelo endpoint POST /api/analyze
// Front envia os PDFs + texto da vaga + URL da empresa
public class AnalysisRequest
{
    public IFormFile ResumeFile { get; set; } = null!;
    public IFormFile LinkedInFile { get; set; } = null!;
    public string JobDescription { get; set; } = string.Empty;
    public string? CompanyUrl { get; set; }
}
