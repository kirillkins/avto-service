<?php
/**
 * Обработчик заявок для хостинга с PHP.
 * Принимает JSON, сохраняет заявку в leads.jsonl вне веб-корня и отправляет письмо.
 * Замените адрес получателя на свой. Папку для заявок можно задать через LEADS_DIR.
 */
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Метод не поддерживается']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Некорректный запрос']);
    exit;
}

$name = trim((string)($data['name'] ?? ''));
$phone = (string)($data['phone'] ?? '');
$agree = !empty($data['agree']);
$message = trim((string)($data['message'] ?? ''));
$source = trim((string)($data['source'] ?? ''));
$context = trim((string)($data['context'] ?? ''));
$page = trim((string)($data['page'] ?? ''));

if (mb_strlen($name) < 2 || strlen(preg_replace('/\D/', '', $phone)) !== 11 || !$agree) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Проверьте имя и телефон']);
    exit;
}

$entry = [
    'name' => $name,
    'phone' => $phone,
    'message' => $message,
    'source' => $source,
    'context' => $context,
    'page' => $page,
    'receivedAt' => date(DATE_ATOM),
];

$leadsDir = getenv('LEADS_DIR') ?: dirname(__DIR__) . '/leads';
if (!is_dir($leadsDir)) {
    @mkdir($leadsDir, 0775, true);
}
$saved = @file_put_contents(
    $leadsDir . '/leads.jsonl',
    json_encode($entry, JSON_UNESCAPED_UNICODE) . PHP_EOL,
    FILE_APPEND | LOCK_EX
);

$to = 'sneg@bsupro.ru';
$subject = 'Новая заявка с сайта Снегосервис';
$body = "Имя: {$name}\nТелефон: {$phone}\nИсточник: {$source}\nКонтекст: {$context}\nСтраница: {$page}\nСообщение: {$message}\n";
$headers = "From: Снегосервис <noreply@snegoservis.ru>\r\nContent-Type: text/plain; charset=UTF-8\r\n";

@mail($to, $subject, $body, $headers);

echo json_encode(['ok' => true]);
