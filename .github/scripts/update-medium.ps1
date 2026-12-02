param(
    [Parameter(Mandatory)]
    [string] $Homepage
)

$ErrorActionPreference = 'Stop'
$homepagePath = (Resolve-Path -LiteralPath $Homepage).Path
$html = [System.IO.File]::ReadAllText($homepagePath)
$marker = '<!-- medium-articles -->'
$markerIndex = $html.IndexOf($marker, [StringComparison]::Ordinal)
if ($markerIndex -lt 0 -or $markerIndex -ne $html.LastIndexOf($marker, [StringComparison]::Ordinal)) {
    throw 'The homepage must contain exactly one Medium article placeholder.'
}

$culture = [System.Globalization.CultureInfo]::InvariantCulture
try {
    $feed = Invoke-WebRequest -Uri 'https://medium.com/feed/piratechain' -TimeoutSec 15 -MaximumRedirection 3
    $xmlSettings = [System.Xml.XmlReaderSettings]::new()
    $xmlSettings.DtdProcessing = [System.Xml.DtdProcessing]::Prohibit
    $xmlSettings.XmlResolver = $null
    $xmlSettings.MaxCharactersInDocument = 5000000
    $xmlSettings.CloseInput = $true
    $reader = [System.Xml.XmlReader]::Create($feed.RawContentStream, $xmlSettings)
    try {
        $document = [System.Xml.XmlDocument]::new()
        $document.Load($reader)
    } finally {
        $reader.Dispose()
    }

    $articles = foreach ($item in $document.SelectNodes('/rss/channel/item')) {
        $title = ([string] $item.SelectSingleNode('title').InnerText).Trim()
        $link = ([string] $item.SelectSingleNode('link').InnerText).Trim()
        $articleUrl = $null
        $published = [DateTimeOffset]::MinValue
        if (-not $title -or -not [Uri]::TryCreate($link, [UriKind]::Absolute, [ref] $articleUrl) -or
            $articleUrl.Scheme -ne 'https' -or $articleUrl.Host -ne 'medium.com' -or
            -not $articleUrl.IsDefaultPort -or $articleUrl.UserInfo -or
            -not $articleUrl.AbsolutePath.StartsWith('/piratechain/', [StringComparison]::OrdinalIgnoreCase) -or
            -not [DateTimeOffset]::TryParse($item.SelectSingleNode('pubDate').InnerText, $culture,
                [System.Globalization.DateTimeStyles]::AssumeUniversal, [ref] $published)) {
            continue
        }

        [pscustomobject] @{
            Title = $title
            Url = $articleUrl.GetLeftPart([UriPartial]::Path)
            Published = $published.UtcDateTime
        }
    }

    if (-not $articles) { throw 'The Medium feed did not contain any usable articles.' }
} catch {
    if ($env:GITHUB_EVENT_NAME -eq 'schedule') {
        throw "Skipping the scheduled deployment because the Medium feed could not be refreshed. $($_.Exception.Message)"
    }
    Write-Warning "The Medium feed could not be refreshed. The homepage will show the direct Medium link. $($_.Exception.Message)"
    return
}

$seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$rows = foreach ($article in ($articles | Sort-Object Published -Descending)) {
    if (-not $seen.Add($article.Url)) { continue }
    $title = [System.Net.WebUtility]::HtmlEncode($article.Title)
    $url = [System.Net.WebUtility]::HtmlEncode($article.Url)
    $date = $article.Published.ToString('MMM d, yyyy', $culture)
    $isoDate = $article.Published.ToString('yyyy-MM-dd', $culture)
    '          <a href="{0}"><time class="story-date" datetime="{1}">{2}</time><strong>{3}</strong><span class="story-platform" aria-hidden="true">Medium</span></a>' -f $url, $isoDate, $date, $title
    if ($seen.Count -eq 3) { break }
}

$articleList = (@('<div class="publication-list" id="publication-items">') + $rows + '        </div>') -join "`n"
[System.IO.File]::WriteAllText($homepagePath, $html.Replace($marker, $articleList))
Write-Output "Added $($seen.Count) recent Medium articles to $Homepage."
