<?php
// Set error reporting
error_reporting(E_ALL);
ini_set('display_errors', 0);

// Enable CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: *');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    exit('Method not allowed');
}

// Get the path from the URL
$path = $_SERVER['REQUEST_URI'];
$path = substr($path, strlen('/image-proxy'));

// Validate the path
if (empty($path)) {
    http_response_code(400);
    exit('Bad request');
}

// Construct the target URL
$baseUrl = 'https://ws-img.chametw.com';
$targetUrl = $baseUrl . $path;

// Initialize cURL
$ch = curl_init();

// Set cURL options
curl_setopt_array($ch, [
    CURLOPT_URL => $targetUrl,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 5,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_HTTPHEADER => [
        'Accept: image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language: en-GB,en-US;q=0.9,en;q=0.8',
        'Origin: https://www.chametw.com',
        'Referer: https://www.chametw.com/',
        'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    ]
]);

// Execute the request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);

// Check for errors
if (curl_errno($ch)) {
    curl_close($ch);
    http_response_code(502);
    exit('Failed to fetch image');
}

curl_close($ch);

// If image not found, redirect to placeholder
if ($httpCode === 404) {
    header('Location: https://via.placeholder.com/300');
    exit();
}

// Set appropriate headers
header('Content-Type: ' . $contentType);
header('Cache-Control: public, max-age=604800'); // Cache for 7 days
header('Pragma: cache');
header('X-Proxy-Cache: ' . ($httpCode === 200 ? 'HIT' : 'MISS'));

// Output the image
echo $response;
?>