using System.Text;
using System.Text.RegularExpressions;
using UglyToad.PdfPig;

namespace AtsApi.Services;

// Serviço responsável por ler PDFs e extrair texto limpo
public partial class PdfReaderService
{
    // Lê o stream de um PDF e retorna o texto puro sem quebras de linha desnecessárias
    public string ExtractTextFromPdf(Stream pdfStream)
    {
        // Validação de magic number: todo PDF começa com %PDF-
        var header = new byte[5];
        var bytesRead = pdfStream.Read(header, 0, 5);
        pdfStream.Position = 0;

        if (bytesRead < 5 || Encoding.ASCII.GetString(header) != "%PDF-")
            throw new InvalidOperationException("O arquivo enviado não é um PDF válido.");

        var sb = new StringBuilder();

        using var document = PdfDocument.Open(pdfStream);
        foreach (var page in document.GetPages())
        {
            sb.AppendLine(page.Text);
        }

        var raw = sb.ToString();
        // Remove múltiplas quebras de linha seguidas, mantendo apenas uma
        raw = MultipleNewlines().Replace(raw, "\n");
        // Remove espaços em branco excessivos
        raw = MultipleSpaces().Replace(raw, " ");
        return raw.Trim();
    }

    [GeneratedRegex(@"\n{3,}")]
    private static partial Regex MultipleNewlines();

    [GeneratedRegex(@"[ \t]{2,}")]
    private static partial Regex MultipleSpaces();
}
