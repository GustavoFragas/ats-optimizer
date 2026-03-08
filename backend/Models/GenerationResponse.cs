namespace AtsApi.Models;

// Retornado pelo endpoint POST /api/generate
// Contém a carta Gupy + link para download do PDF otimizado
public class GenerationResponse
{
    public string GupyCoverLetter { get; set; } = string.Empty;
    public string OptimizedResumePdfUrl { get; set; } = string.Empty;
    public string LinkedInColdMessage { get; set; } = string.Empty;
    public List<ProjectSuggestion> MicroProjects { get; set; } = [];
}

public class ProjectSuggestion
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Stack { get; set; } = string.Empty;
    public string Difficulty { get; set; } = string.Empty;
}
