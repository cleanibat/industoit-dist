<?php
// Formulaire d'étude IndusToit. Réglages hors du site : ../industoit_private/config.php (voir README).
date_default_timezone_set('Europe/Paris');
$dir = dirname($_SERVER['DOCUMENT_ROOT']) . '/industoit_private';
$conf = is_file("$dir/config.php") ? require "$dir/config.php" : [];   // ['dest'=>'...', 'from'=>'...', 'test'=>'...']
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('Méthode non autorisée'); }
if (!empty($_POST['site_web'])) { header('Location: /merci/', true, 303); exit; }          // robot
function v($k, $n = 300) { $x = $_POST[$k] ?? ''; if (is_array($x)) $x = implode(', ', array_filter($x, 'is_string')); $x = trim(strip_tags((string)$x)); if ($k !== 'message') $x = preg_replace('/\s+/u', ' ', $x); return mb_substr($x, 0, $n); }
$l = ['Besoin' => v('besoin'), 'Support' => v('support'), 'Bâtiment' => v('batiment'), 'Surface (m²)' => v('surface', 12), 'Mesure IGN' => v('batiments', 2000), 'Construction' => v('annee'),
      'Adresse' => v('adresse'), 'Échéance' => v('echeance'), 'Entreprise' => v('societe'), 'Nom' => v('nom'), 'E-mail' => v('email'), 'Téléphone' => v('telephone', 40), 'Précisions' => v('message', 4000), 'Autres sites' => v('sites', 3000), 'Source' => v('source'), 'Origine' => v('origine', 900)];
$mailOk = filter_var($l['E-mail'], FILTER_VALIDATE_EMAIL);
if ($l['Nom'] === '' || $l['Entreprise'] === '' || (!$mailOk && $l['Téléphone'] === '')) { http_response_code(400); exit('Merci d’indiquer votre entreprise, votre nom et un moyen de vous joindre.'); }
// 1) Sauvegarde avant l'envoi
$sauve = false;
if (is_dir($dir) && ($fh = @fopen("$dir/demandes.csv", 'a'))) {
  flock($fh, LOCK_EX); if (fstat($fh)['size'] === 0) fputcsv($fh, array_merge(['Date'], array_keys($l)), ';');
  $sauve = fputcsv($fh, array_merge([date('Y-m-d H:i:s')], array_map(fn($x) => preg_match('/^[=+\-@]/', $x) ? "'$x" : str_replace(["\r", "\n"], ' ', $x), array_values($l))), ';') !== false; fclose($fh); @chmod("$dir/demandes.csv", 0600);
}
// 2) E-mail
$dest = (isset($_GET['test']) && !empty($conf['test'])) ? $conf['test'] : ($conf['dest'] ?? '');
$envoi = false;
if ($dest !== '') {
  $txt = "Nouvelle demande d'étude\n\n"; foreach ($l as $k => $x) if ($x !== '') $txt .= "$k : $x\n";
  $h = 'From: ' . $conf['from'] . "\r\nContent-Type: text/plain; charset=UTF-8\r\n" . ($mailOk ? 'Reply-To: ' . $mailOk . "\r\n" : '');
  $sujet = (strpos($l['Mesure IGN'], 'Façades') === 0 || $l['Besoin'] === 'Nettoyage de façade' ? 'Étude façade : ' : 'Étude toiture : ') . preg_replace('/[\r\n]+/', ' ', $l['Entreprise']) . ($l['Surface (m²)'] !== '' ? ' (' . $l['Surface (m²)'] . ' m²)' : '');
  $envoi = @mail($dest, '=?UTF-8?B?' . base64_encode($sujet) . '?=', $txt, $h);
}
if (!$sauve && !$envoi) { http_response_code(500); exit('Votre demande n’a pas pu être enregistrée. Appelez-nous, nous la prendrons par téléphone.'); }
header('Location: /merci/', true, 303);
