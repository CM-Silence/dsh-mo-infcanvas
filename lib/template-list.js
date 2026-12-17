import { LANGUAGES } from './terms.js';

// Only untouched entries are generated in the current UI language. Once
// edited, their title, description and workflow are user-authored content.
export const templateRows=`recipeBranch|按条件切换场景|Choose a scene|場面を切り替える|Elegir escena|Choisir une scène|Szene auswählen|Выбор сцены|Escolher cena
recipeBranchHint|切换条件后从 Start 运行，查看清晨和傍晚两种文案。|Toggle the condition and run from Start to choose morning or dusk.|条件を切り替えて Start から実行し、朝と夕方の文章を選びます。|Cambia la condición y ejecuta para elegir mañana o tarde.|Basculer la condition et lancer pour choisir le matin ou le soir.|Bedingung ändern und ab Start Morgen oder Abend auswählen.|Переключите условие и запустите от Start для выбора утра или вечера.|Alterne a condição e execute para escolher manhã ou entardecer.
recipeParallel|并行编排两段文案|Combine parallel drafts|2 つの文章を並列に作成|Unir textos en paralelo|Assembler deux textes en parallèle|Texte parallel vorbereiten|Параллельные тексты|Textos em paralelo
recipeParallelHint|同时准备两段文字，等两路都完成后拼成一篇文稿。|Prepare two passages together and join them after both finish.|2 つの文章を同時に準備し、両方の完了後に結合します。|Prepara dos textos a la vez y únelos al terminar.|Préparer deux textes en parallèle puis les réunir.|Zwei Texte gleichzeitig erstellen und danach verbinden.|Подготовьте два текста одновременно и объедините их после завершения.|Prepare dois textos ao mesmo tempo e una-os ao concluir.
recipeLoop|循环累加 1 到 5|Sum 1 to 5 in a loop|1 から 5 まで加算|Sumar de 1 a 5|Somme de 1 à 5|Summe von 1 bis 5|Сумма от 1 до 5|Somar de 1 a 5
recipeLoopHint|把每轮索引加到总数中。试着修改结束值或步长。|Add the index to a running total. Try changing the end or step.|各回の値を合計します。終了値や増分を変えてみてください。|Suma cada índice al total. Prueba a cambiar el fin o el paso.|Ajouter chaque indice au total. Essayer une autre fin ou un autre pas.|Index zur Summe addieren. Endwert oder Schritt ändern.|Добавляйте индекс к сумме. Измените конец или шаг.|Some o índice ao total. Experimente mudar o fim ou o passo.
recipeImageVideo|图生视频|Image to video|画像から動画へ|Imagen a vídeo|Image en vidéo|Bild zu Video|Из фото в видео|Imagem para vídeo
recipeImageVideoHint|先根据文字生成首帧，再把生成的图交给视频模型。|Generate the first frame from text, then pass it to a video model.|文章から最初の画像を生成し、動画モデルに渡します。|Genera el primer fotograma y pásalo al modelo de vídeo.|Générer une première image à partir du texte, puis créer la vidéo.|Erstes Bild aus Text erzeugen und ans Videomodell übergeben.|Создайте первый кадр по тексту и передайте видеомодели.|Gere o primeiro quadro a partir do texto e envie ao modelo de vídeo.
recipeAudio|音频剪辑与淡入淡出|Trim and fade audio|音声のカットとフェード|Recorte y fundido de audio|Couper et fondre un son|Audio schneiden und ausblenden|Обрезка и затухание звука|Cortar e suavizar áudio
recipeAudioHint|导入音频，在本地调整音量，为首尾加上渐变。|Load audio, adjust the level and fade both ends locally.|音声を読み込み、音量を調整して前後をフェードします。|Importa audio, ajusta el volumen y suaviza los extremos localmente.|Importer un son, ajuster le volume et appliquer des fondus en local.|Audio laden, Lautstärke ändern und lokal ein- und ausblenden.|Загрузите звук, настройте громкость и плавное начало и конец.|Importe áudio, ajuste o volume e aplique fades localmente.
recipeTable|批量整理文案|Clean up a column|表の文章を一括整理|Editar una columna|Nettoyer une colonne|Spalte bearbeiten|Обработать столбец|Editar uma coluna
recipeCompare|裁图与配色|Crop and pick colors|切り抜きと配色|Recorte y colores|Recadrage et couleurs|Zuschnitt und Farben|Обрезка и палитра|Recorte e cores
recipeVideo|三帧分镜拼版|Three-frame storyboard|3 コマの絵コンテ|Guion de tres cuadros|Storyboard en trois images|Storyboard mit drei Bildern|Три кадра в ряд|Storyboard de três quadros
recipeDraft|原稿与 AI 改写|Original or AI rewrite|原文と AI リライト|Original o versión de IA|Original ou réécriture IA|Original oder KI-Text|Исходник или текст ИИ|Original ou versão da IA
recipeTableHint|循环读取表格里的两行文字，统一用词后合成文稿。|Loop over two table rows, replace words and combine the text.|表の 2 行を順に読み、語句を置換して文章にまとめます。|Recorre dos filas, sustituye palabras y combina el texto.|Parcourir deux lignes, remplacer des mots et réunir le texte.|Zwei Zeilen durchlaufen, Wörter ersetzen und Texte verbinden.|Обойдите две строки таблицы, замените слова и объедините текст.|Percorra duas linhas, substitua palavras e una os textos.
recipeCompareHint|并行裁图和提取配色，再滑动对比原图和方图。|Crop and extract colors together, then compare both images.|切り抜きと色の抽出を並列実行して画像を比較します。|Recorta y extrae colores a la vez, luego compara las imágenes.|Recadrer et extraire les couleurs en parallèle, puis comparer.|Parallel zuschneiden und Farben ermitteln, dann vergleichen.|Параллельно обрежьте и извлеките цвета, затем сравните.|Corte e extraia cores em paralelo, depois compare as imagens.
recipeVideoHint|同时截取第 0、1、2 秒的画面，等三路完成后拼成一排。|Capture frames at 0, 1 and 2 seconds in parallel, then stitch them together.|0、1、2 秒のフレームを同時に抽出し、揃ってから並べます。|Captura en paralelo los segundos 0, 1 y 2 y une los fotogramas.|Extraire en parallèle les images à 0, 1 et 2 s, puis les assembler.|Bilder bei 0, 1 und 2 s parallel erfassen und verbinden.|Параллельно извлеките кадры на 0, 1 и 2 с и объедините их.|Capture em paralelo os quadros de 0, 1 e 2 s e una-os.
recipeDraftHint|默认保留原稿。勾选条件后才调用对话模型改写。|Keep the original by default. Enable the condition for an AI rewrite.|通常は原文を保持します。条件をオンにすると AI で書き換えます。|Conserva el original. Activa la condición para reescribir con IA.|Conserver l’original. Cocher la condition pour lancer la réécriture IA.|Original behalten. Bedingung für KI-Überarbeitung aktivieren.|Сохраняет оригинал. Включите условие для правки с ИИ.|Mantém o original. Ative a condição para reescrever com IA.`;
const labels=new Map(templateRows.split('\n').map(line=>{
  const [key,...values]=line.split('|');
  return [key,values];
}));
const presets=[
  ['recipeBranch','execBranch','variable','document'],
  ['recipeParallel','sequence','join','variable'],
  ['recipeLoop','forLoop','math','variable'],
  ['recipeImageVideo','text','image','video'],
  ['recipeCompare','image','sequence','compare'],
  ['recipeVideo','video','sequence','collage'],
  ['recipeTable','table','forLoop','document'],
  ['recipeDraft','execBranch','writeText','document'],
  ['recipeAudio','audio','trimAudio']
];

export function templateList(manifest,language) {
  const locale=Math.max(0,LANGUAGES.indexOf(language));
  const entries=manifest.items.filter(item=>!item.deleted);
  const replaced=new Set(manifest.items.map(item=>item.id));
  for(const [id,...icons] of presets) if(!replaced.has(id)) {
    entries.push({id,icons,title:labels.get(id)[locale],description:labels.get(id+'Hint')[locale]});
  }
  return entries;
}
