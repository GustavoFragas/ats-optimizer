using System.Text;
using HtmlAgilityPack;

namespace AtsApi.Services;

// Serviço que faz scraping do site da empresa para extrair valores culturais
public class CompanyScraperService
{
    private readonly HttpClient _httpClient;
    private readonly LlmService _llmService;

    public CompanyScraperService(HttpClient httpClient, LlmService llmService)
    {
        _httpClient = httpClient;
        _llmService = llmService;
    }

    // Extrai o conteúdo textual relevante (<p>) da URL e pede à IA para resumir os valores
    public async Task<List<string>> ExtractCompanyValuesAsync(string companyUrl)
    {
        // Validação básica: só aceita http/https
        if (!Uri.TryCreate(companyUrl, UriKind.Absolute, out var uri) ||
            (uri.Scheme != "http" && uri.Scheme != "https"))
            return [];

        var pageText = await ScrapePageTextAsync(uri.ToString());
        if (string.IsNullOrWhiteSpace(pageText))
            return [];

        // Limita o texto para não estourar o contexto da IA
        if (pageText.Length > 8000)
            pageText = pageText[..8000];

        var prompt = $"""
            Analise o texto abaixo extraído do site de uma empresa.
            Extraia os valores e a cultura desta empresa em exatamente 3 tópicos curtos (1 frase cada).
            Retorne APENAS um JSON array de strings, exemplo: ["valor1","valor2","valor3"]
            
            Texto do site:
            {pageText}
            """;

        return await _llmService.GetJsonArrayAsync(prompt);
    }

    private async Task<string> ScrapePageTextAsync(string url)
    {
        try
        {
            var html = await _httpClient.GetStringAsync(url);
            var doc = new HtmlDocument();
            doc.LoadHtml(html);

            var sb = new StringBuilder();
            var paragraphs = doc.DocumentNode.SelectNodes("//p");
            if (paragraphs is null) return string.Empty;

            foreach (var p in paragraphs)
            {
                var text = HtmlEntity.DeEntitize(p.InnerText).Trim();
                if (!string.IsNullOrWhiteSpace(text))
                    sb.AppendLine(text);
            }

            return sb.ToString();
        }
        catch
        {
            return string.Empty;
        }
    }
}
