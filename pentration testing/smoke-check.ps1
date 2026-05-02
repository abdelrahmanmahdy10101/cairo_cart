$baseUrl = "http://127.0.0.1:5001"

$targets = @(
    @{ Name = "Root"; Url = "$baseUrl/" },
    @{ Name = "Favicon"; Url = "$baseUrl/favicon.ico" },
    @{ Name = "Health"; Url = "$baseUrl/api/health" },
    @{ Name = "Categories"; Url = "$baseUrl/api/catalog/categories" },
    @{ Name = "Products"; Url = "$baseUrl/api/catalog/products?limit=3" }
)

foreach ($target in $targets) {
    try {
        $response = Invoke-WebRequest -Uri $target.Url -UseBasicParsing -TimeoutSec 15
        [pscustomobject]@{
            Name = $target.Name
            StatusCode = $response.StatusCode
            Url = $target.Url
        }
    } catch {
        $statusCode = $null
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }

        [pscustomobject]@{
            Name = $target.Name
            StatusCode = $statusCode
            Url = $target.Url
        }
    }
}
