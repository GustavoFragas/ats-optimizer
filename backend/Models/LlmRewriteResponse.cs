namespace AtsApi.Models;

// Resposta do Prompt 2 da IA: currículo estruturado + carta Gupy + novos campos
public class LlmRewriteResponse
{
    public StructuredResume Resume { get; set; } = new();
    public string GupyCoverLetter { get; set; } = string.Empty;
    public string LinkedInColdMessage { get; set; } = string.Empty;
    public List<ProjectSuggestion> MicroProjects { get; set; } = [];
}
