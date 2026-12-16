// DSH built-in locales, one complete row per UI string.
const languages = ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt'];
const rows = `tab|无限画布|Canvas|無限キャンバス|Lienzo|Canevas|Leinwand|Холст|Tela
language|zh|en|ja|es|fr|de|ru|pt
hideGrid|隐藏网格|Hide grid|グリッドを非表示|Ocultar cuadrícula|Masquer la grille|Raster ausblenden|Скрыть сетку|Ocultar grade
showGrid|显示网格|Show grid|グリッドを表示|Mostrar cuadrícula|Afficher la grille|Raster anzeigen|Показать сетку|Mostrar grade
toggleGrid|显示或隐藏网格|Toggle grid|グリッドの表示切替|Alternar cuadrícula|Afficher ou masquer la grille|Raster umschalten|Переключить сетку|Alternar grade
sizePresets|尺寸预设|Size presets|サイズのプリセット|Tamaños predefinidos|Tailles prédéfinies|Größenvorgaben|Размеры|Tamanhos predefinidos
customSize|自定义尺寸|Custom size|カスタムサイズ|Tamaño personalizado|Taille personnalisée|Eigene Größe|Свой размер|Tamanho personalizado
allProviders|返回提供商列表|Back to providers|プロバイダー一覧に戻る|Volver a proveedores|Retour aux fournisseurs|Zurück zu Anbietern|К списку провайдеров|Voltar aos provedores
editPresets|编辑提示词预设|Edit prompt presets|プロンプトのプリセットを編集|Editar preajustes de instrucciones|Modifier les préréglages de prompt|Prompt-Vorlagen bearbeiten|Изменить шаблоны промптов|Editar predefinições de prompt
presetUpgrade|请更新 dsh-mo-anything 后编辑提示词预设|Update dsh-mo-anything to edit prompt presets|プリセットを編集するには dsh-mo-anything を更新してください|Actualiza dsh-mo-anything para editar preajustes|Mettez à jour dsh-mo-anything pour modifier les préréglages|Zum Bearbeiten der Vorlagen dsh-mo-anything aktualisieren|Обновите dsh-mo-anything для изменения шаблонов|Atualize dsh-mo-anything para editar predefinições
assistant|画布助手|Canvas assistant|キャンバスアシスタント|Asistente de lienzo|Assistant du canevas|Leinwandassistent|Помощник холста|Assistente da tela
chatProgress|对话进度|Chat progress|会話の進行状況|Progreso del chat|Suivi de la discussion|Chatverlauf|Ход диалога|Progresso da conversa
hideInput|收起输入框|Hide composer|入力欄を閉じる|Ocultar entrada|Masquer la saisie|Eingabe ausblenden|Свернуть поле ввода|Ocultar entrada
hideChat|收起聊天栏|Hide chat|チャットを閉じる|Ocultar chat|Masquer la discussion|Chat ausblenden|Свернуть чат|Ocultar conversa
chatHint|告诉助手你想搭建的工作流|Describe the workflow you want to build|作成したいワークフローを伝えてください|Describe el flujo que quieres crear|Décrivez le flux à créer|Beschreibe den gewünschten Workflow|Опишите нужный рабочий процесс|Descreva o fluxo que deseja criar
proposal|工作流草案|Workflow draft|ワークフローの下書き|Borrador de flujo|Brouillon de flux|Workflow-Entwurf|Черновик процесса|Rascunho de fluxo
addDraft|添加到画布|Add to canvas|キャンバスに追加|Añadir al lienzo|Ajouter au canevas|Zur Leinwand hinzufügen|Добавить на холст|Adicionar à tela
dismissDraft|忽略草案|Dismiss draft|下書きを破棄|Descartar borrador|Ignorer le brouillon|Entwurf verwerfen|Отклонить черновик|Descartar rascunho
draftStale|模型或引用的节点已更改，请让助手重新搭建|Models or referenced nodes changed. Ask the assistant for a new draft.|モデルまたは参照ノードが変更されました。下書きを再作成してください|Cambiaron los modelos o nodos. Pide otro borrador.|Les modèles ou nœuds ont changé. Demandez un autre brouillon.|Modelle oder Knoten geändert. Neuen Entwurf anfordern.|Модели или узлы изменились. Запросите новый черновик.|Modelos ou nós alterados. Solicite outro rascunho.
draftAdded|工作流已添加，可撤销|Workflow added. You can undo this.|追加しました。元に戻せます|Flujo añadido. Puedes deshacerlo.|Flux ajouté. Action réversible.|Workflow hinzugefügt. Rückgängig möglich.|Процесс добавлен. Можно отменить.|Fluxo adicionado. É possível desfazer.
searchFields|搜索参数名称或说明|Search parameter names or descriptions|パラメータ名や説明を検索|Buscar parámetros o descripciones|Chercher un paramètre ou une description|Parameter oder Beschreibung suchen|Поиск по параметрам и описаниям|Buscar parâmetros ou descrições
on|开启|On|オン|Activado|Activé|Ein|Вкл.|Ativado
off|关闭|Off|オフ|Desactivado|Désactivé|Aus|Выкл.|Desativado
aspect|宽高比|Aspect ratio|縦横比|Relación de aspecto|Format d’image|Seitenverhältnis|Соотношение сторон|Proporção
tier|分辨率档位|Resolution|解像度|Resolución|Résolution|Auflösung|Разрешение|Resolução
text|文字|Text|テキスト|Texto|Texte|Text|Текст|Texto
image|图片|Image|画像|Imagen|Image|Bild|Изображение|Imagem
audio|音频|Audio|音声|Audio|Audio|Audio|Аудио|Áudio
video|视频|Video|動画|Vídeo|Vidéo|Video|Видео|Vídeo
textSource|文字提示|Text prompt|テキストプロンプト|Prompt de texto|Prompt texte|Textprompt|Текстовый запрос|Prompt de texto
imageSource|参考图片|Image reference|参照画像|Imagen de referencia|Image de référence|Referenzbild|Исходное изображение|Imagem de referência
audioSource|参考音频|Audio reference|参照音声|Audio de referencia|Audio de référence|Referenzaudio|Исходное аудио|Áudio de referência
videoSource|参考视频|Video reference|参照動画|Vídeo de referencia|Vidéo de référence|Referenzvideo|Исходное видео|Vídeo de referência
imageNode|图片生成|Generate image|画像生成|Generar imagen|Générer une image|Bild erzeugen|Создать изображение|Gerar imagem
audioNode|音频生成|Generate audio|音声生成|Generar audio|Générer du son|Audio erzeugen|Создать аудио|Gerar áudio
videoNode|视频生成|Generate video|動画生成|Generar vídeo|Générer une vidéo|Video erzeugen|Создать видео|Gerar vídeo
input|输入|Input|入力|Entrada|Entrée|Eingang|Вход|Entrada
output|输出|Output|出力|Salida|Sortie|Ausgang|Выход|Saída
sources|素材|Sources|素材|Recursos|Sources|Quellen|Материалы|Fontes
nodes|生成节点|Generators|生成ノード|Generadores|Générateurs|Generatoren|Генераторы|Geradores
add|添加节点|Add node|ノードを追加|Añadir nodo|Ajouter un nœud|Knoten hinzufügen|Добавить узел|Adicionar nó
welcome|从一个节点开始|Start with a node|ノードから始めましょう|Empieza con un nodo|Commencez par un nœud|Mit einem Knoten beginnen|Начните с узла|Comece com um nó
welcomeHint|双击空白处添加节点，或拖入图片和视频|Double-click to add a node, or drop images and videos here|ダブルクリックで追加、または画像や動画をドロップ|Haz doble clic o arrastra imágenes y vídeos|Double-cliquez ou déposez des images ou des vidéos|Doppelklicken oder Bilder und Videos ablegen|Дважды нажмите или перетащите фото и видео|Clique duas vezes ou arraste imagens e vídeos
template|图生视频模板|Image to video|画像から動画へ|Imagen a vídeo|Image en vidéo|Bild zu Video|Из фото в видео|Imagem para vídeo
noTemplate|需要生图模型和支持本地参考图的视频模型|Add an image model and a video model that accepts local images.|画像モデルとローカル画像対応の動画モデルが必要です|Añade modelos de imagen y de vídeo que acepten imágenes locales.|Ajoutez un modèle image et un modèle vidéo acceptant les images locales.|Bildmodell und Videomodell mit lokalen Bildeingaben erforderlich.|Нужны модель изображений и видеомодель с локальными изображениями.|Adicione um modelo de imagem e um de vídeo que aceite imagens locais.
search|搜索节点|Search nodes|ノードを検索|Buscar nodos|Chercher un nœud|Knoten suchen|Поиск узлов|Buscar nós
searchModels|搜索模型或提供商|Search models or providers|モデル・提供元を検索|Buscar modelos o proveedores|Rechercher un modèle ou fournisseur|Modelle oder Anbieter suchen|Поиск модели или провайдера|Buscar modelos ou provedores
nothing|无匹配项|No matches|該当なし|Sin coincidencias|Aucun résultat|Keine Treffer|Нет совпадений|Sem resultados
model|模型|Model|モデル|Modelo|Modèle|Modell|Модель|Modelo
models|刷新模型|Refresh models|モデルを更新|Actualizar modelos|Actualiser les modèles|Modelle aktualisieren|Обновить модели|Atualizar modelos
refreshed|已同步 Anything 模型|Anything models updated|モデルを同期しました|Modelos actualizados|Modèles synchronisés|Modelle aktualisiert|Модели обновлены|Modelos atualizados
prompt|提示词|Prompt|プロンプト|Prompt|Prompt|Prompt|Запрос|Prompt
openPrompt|提示词编辑与预览|Prompt editor and preview|プロンプトの編集とプレビュー|Editar y previsualizar prompt|Édition et aperçu du prompt|Prompt bearbeiten und ansehen|Редактор и просмотр запроса|Editar e visualizar prompt
fullPrompt|应用预设后|With preset applied|適用後のプロンプト|Con el preajuste|Avec le préréglage|Mit Vorlage|С шаблоном|Com predefinição
write|写下提示词…|Write a prompt…|プロンプトを入力…|Escribe un prompt…|Saisissez un prompt…|Prompt eingeben…|Введите запрос…|Escreva um prompt…
linked|已接入上游文字，断开后恢复草稿|Linked text replaces your draft until disconnected.|接続中は入力元を使用。切断すると下書きに戻ります|Desconecta para recuperar tu borrador.|Débranchez pour retrouver votre brouillon.|Nach dem Trennen wird der Entwurf wiederhergestellt.|После отключения вернётся черновик.|Desconecte para restaurar o rascunho.
join|文字拼接|Join text|テキスト結合|Unir texto|Assembler du texte|Texte verbinden|Соединить текст|Juntar texto
format|文本模板|Text template|テキストテンプレート|Plantilla de texto|Modèle de texte|Textvorlage|Шаблон текста|Modelo de texto
processors|文本处理|Text tools|テキスト処理|Herramientas de texto|Outils de texte|Textwerkzeuge|Обработка текста|Ferramentas de texto
addPart|增加文字输入|Add text input|入力を追加|Añadir entrada de texto|Ajouter une entrée|Texteingang hinzufügen|Добавить вход|Adicionar entrada de texto
removePart|移除最后一个输入|Remove last input|最後の入力を削除|Quitar última entrada|Retirer la dernière entrée|Letzten Eingang entfernen|Убрать последний вход|Remover última entrada
separator|分隔符|Separator|区切り文字|Separador|Séparateur|Trennzeichen|Разделитель|Separador
direct|直接拼接|No separator|区切りなし|Sin separador|Sans séparateur|Ohne Trennzeichen|Без разделителя|Sem separador
expandFields|更多输入|More inputs|入力を展開|Más entradas|Plus d’entrées|Mehr Eingänge|Все входы|Mais entradas
collapse|收起输入|Collapse|折りたたむ|Contraer|Réduire|Einklappen|Свернуть|Recolher
negative|负面提示词|Negative prompt|ネガティブプロンプト|Prompt negativo|Prompt négatif|Negativer Prompt|Негативный запрос|Prompt negativo
preset|提示词预设|Prompt preset|プリセット|Preajuste|Préréglage|Prompt-Vorlage|Шаблон запроса|Predefinição
none|不使用预设|No preset|プリセットなし|Sin preajuste|Aucun préréglage|Keine Vorlage|Без шаблона|Sem predefinição
fixedPreset|固定预设直接使用全文|A fixed preset supplies the entire prompt.|固定プリセットの全文を使用します|Se usará el texto fijo completo.|Le texte fixe est utilisé en entier.|Feste Vorlage liefert den gesamten Prompt.|Будет использован весь текст шаблона.|O texto fixo será usado por inteiro.
ai|AI 优化|Refine|AI 最適化|Mejorar|Améliorer|Verfeinern|Улучшить|Otimizar
aiTitle|AI 提示词优化|Refine prompt with AI|AI でプロンプトを最適化|Mejorar prompt con IA|Améliorer le prompt par IA|Prompt mit KI verfeinern|Улучшить запрос с ИИ|Otimizar prompt com IA
aiHint|使用 DSH 默认对话模型，只优化本节点的文字|Uses the default DSH chat model for this node’s text only.|DSH の既定モデルでこのノードの文だけを編集します|Usa el modelo de DSH solo para este texto.|Le modèle DSH par défaut modifie seulement ce texte.|Das DSH-Standardmodell bearbeitet nur diesen Text.|Модель DSH изменит только текст этого узла.|O modelo padrão do DSH edita só este texto.
suggestion|优化建议|Suggestion|提案|Sugerencia|Suggestion|Vorschlag|Вариант|Sugestão
apply|采用|Apply|適用|Aplicar|Appliquer|Übernehmen|Применить|Aplicar
cancel|取消|Cancel|キャンセル|Cancelar|Annuler|Abbrechen|Отмена|Cancelar
close|关闭|Close|閉じる|Cerrar|Fermer|Schließen|Закрыть|Fechar
settings|节点参数|Node settings|ノード設定|Ajustes del nodo|Paramètres du nœud|Knoteneinstellungen|Настройки узла|Parâmetros do nó
defaults|沿用 Anything 设置|Use Anything settings|Anything 設定を使用|Usar ajustes de Anything|Réglages d’Anything|Anything-Einstellungen|Настройки Anything|Ajustes do Anything
quality|质量|Quality|品質|Calidad|Qualité|Qualität|Качество|Qualidade
size|尺寸|Size|サイズ|Tamaño|Dimensions|Größe|Размер|Tamanho
mode|参考图用途|Image role|画像の用途|Función de imagen|Rôle de l’image|Bildfunktion|Роль изображения|Função da imagem
first_frame|首帧|First frame|先頭フレーム|Primer fotograma|Première image|Erstes Bild|Первый кадр|Primeiro quadro
first_last_frames|首尾帧|First and last frames|先頭と最終フレーム|Primer y último fotograma|Première et dernière images|Erstes und letztes Bild|Первый и последний кадры|Quadros inicial e final
reference|主体或风格参考|Subject or style|被写体・スタイル|Sujeto o estilo|Sujet ou style|Motiv oder Stil|Объект или стиль|Assunto ou estilo
order|参考顺序|Reference order|参照の順序|Orden de referencias|Ordre des références|Referenzfolge|Порядок материалов|Ordem de referências
earlier|前移|Move earlier|前へ|Adelantar|Avancer|Nach vorn|Раньше|Antecipar
later|后移|Move later|後ろへ|Retrasar|Reculer|Nach hinten|Позже|Adiar
upload|导入素材|Import media|素材を読み込む|Importar medios|Importer un média|Medien importieren|Добавить файл|Importar mídia
choose|选择文件|Choose file|ファイルを選択|Elegir archivo|Choisir un fichier|Datei wählen|Выбрать файл|Escolher arquivo
replace|更换素材|Replace file|素材を変更|Cambiar archivo|Changer de fichier|Datei ersetzen|Заменить файл|Trocar arquivo
url|粘贴素材链接|Paste a media URL|素材の URL を貼り付け|Pegar enlace|Coller une URL|Medien-URL einfügen|Вставьте ссылку|Colar URL
download|下载|Download|ダウンロード|Descargar|Télécharger|Herunterladen|Скачать|Baixar
preview|预览|Preview|プレビュー|Vista previa|Aperçu|Vorschau|Просмотр|Prévia
history|历史结果|Output history|出力履歴|Historial|Historique|Ergebnisse|История|Histórico
useResult|设为输出|Set as output|出力に設定|Usar como salida|Utiliser comme sortie|Als Ausgabe nutzen|На выход|Usar como saída
dirty|待更新|Out of date|要更新|Sin actualizar|À actualiser|Veraltet|Устарело|Desatualizado
run|生成|Generate|生成|Generar|Générer|Erzeugen|Создать|Gerar
runAll|运行全部|Run all|すべて実行|Ejecutar todo|Tout lancer|Alle starten|Запустить всё|Executar tudo
runSelected|运行选中|Run selection|選択を実行|Ejecutar selección|Lancer la sélection|Auswahl starten|Запустить выделенные|Executar seleção
runCount|将依次提交以下生成任务，可能产生费用|These requests will run in order and may incur charges.|次の生成を順に実行します。料金がかかる場合があります|Se ejecutarán en orden y pueden generar cargos.|Ces générations seront lancées dans l’ordre et peuvent être facturées.|Diese Aufträge laufen nacheinander und können Kosten verursachen.|Задания будут выполнены по очереди. Возможна оплата.|As tarefas serão enviadas em ordem e poderão ter custos.
running|生成中|Generating|生成中|Generando|Génération|Läuft|Создание|Gerando
queued|排队中|Queued|待機中|En cola|En attente|Wartend|В очереди|Na fila
stop|停止|Stop|停止|Detener|Arrêter|Anhalten|Остановить|Parar
stopping|正在停止|Stopping|停止中|Deteniendo|Arrêt en cours|Wird gestoppt|Остановка|Parando
complete|生成完成|Generation complete|生成完了|Generación terminada|Génération terminée|Fertig|Готово|Geração concluída
cancelled|已停止，服务商可能仍在处理|Stopped. The provider may still be processing.|停止しました。提供元で処理中の可能性があります|Se detuvo. El proveedor puede seguir procesando.|Arrêté. Le fournisseur traite peut-être encore la demande.|Gestoppt. Der Anbieter arbeitet eventuell noch.|Остановлено. Провайдер ещё может выполнять запрос.|Parado. O provedor pode continuar processando.
select|选择|Select|選択|Seleccionar|Sélection|Auswahl|Выделение|Selecionar
pan|平移|Pan|移動|Desplazar|Déplacer|Verschieben|Перемещение|Mover
zoomIn|放大|Zoom in|拡大|Acercar|Agrandir|Vergrößern|Приблизить|Ampliar
zoomOut|缩小|Zoom out|縮小|Alejar|Réduire|Verkleinern|Отдалить|Reduzir
reset|重置缩放|Reset zoom|ズームをリセット|Restablecer zoom|Réinitialiser le zoom|Zoom zurücksetzen|Сбросить масштаб|Redefinir zoom
fit|适应画布|Fit view|全体を表示|Ajustar vista|Tout afficher|Alles einpassen|Показать всё|Ajustar tela
focus|聚焦选中|Focus selection|選択に合わせる|Centrar selección|Cadrer la sélection|Auswahl fokussieren|К выделению|Focar seleção
arrange|自动排列|Auto layout|自動配置|Ordenar|Réorganiser|Anordnen|Упорядочить|Organizar
map|小地图|Minimap|ミニマップ|Minimapa|Minicarte|Minikarte|Мини-карта|Minimapa
expand|展开画布|Expand canvas|拡大表示|Ampliar lienzo|Agrandir|Maximieren|Развернуть|Expandir
shrink|退出全屏|Exit full screen|全画面を終了|Salir de pantalla completa|Quitter le plein écran|Vollbild beenden|Свернуть|Sair da tela cheia
undo|撤销|Undo|元に戻す|Deshacer|Annuler|Rückgängig|Отменить|Desfazer
redo|重做|Redo|やり直す|Rehacer|Rétablir|Wiederholen|Повторить|Refazer
more|更多操作|More actions|その他|Más acciones|Autres actions|Mehr Aktionen|Ещё|Mais ações
rename|重命名|Rename|名前を変更|Renombrar|Renommer|Umbenennen|Переименовать|Renomear
copy|复制|Copy|コピー|Copiar|Copier|Kopieren|Копировать|Copiar
paste|粘贴|Paste|貼り付け|Pegar|Coller|Einfügen|Вставить|Colar
cut|剪切|Cut|切り取り|Cortar|Couper|Ausschneiden|Вырезать|Recortar
duplicate|创建副本|Duplicate|複製|Duplicar|Dupliquer|Duplizieren|Дублировать|Duplicar
delete|删除|Delete|削除|Eliminar|Supprimer|Löschen|Удалить|Excluir
unlink|断开连接|Disconnect|接続を解除|Desconectar|Déconnecter|Trennen|Отключить|Desconectar
selectAll|全选|Select all|すべて選択|Seleccionar todo|Tout sélectionner|Alle auswählen|Выделить всё|Selecionar tudo
save|保存画布|Save canvas|保存|Guardar|Enregistrer|Speichern|Сохранить|Salvar
saved|已保存|Saved|保存済み|Guardado|Enregistré|Gespeichert|Сохранено|Salvo
saving|保存中|Saving|保存中|Guardando|Enregistrement|Speichert|Сохранение|Salvando
export|导出工作流|Export workflow|ワークフローを書き出す|Exportar flujo|Exporter le flux|Ablauf exportieren|Экспорт схемы|Exportar fluxo
import|导入工作流|Import workflow|ワークフローを読み込む|Importar flujo|Importer le flux|Ablauf importieren|Импорт схемы|Importar fluxo
importHint|替换当前画布？可以撤销。素材文件仅在原会话可用。|Replace the canvas? You can undo. Files stay in the original session.|置き換えますか？元に戻せます。素材は元のセッションのみで使えます。|¿Reemplazar? Se puede deshacer. Los archivos quedan en la sesión original.|Remplacer le canevas ? Action réversible. Les fichiers restent dans la session initiale.|Ersetzen? Rückgängig möglich. Dateien bleiben in der ursprünglichen Sitzung.|Заменить холст? Действие обратимо. Файлы остаются в исходном сеансе.|Substituir? É possível desfazer. Os arquivos ficam na sessão original.
exportHint|工作流包含提示词和链接，不含媒体文件|Includes prompts and URLs. Media files stay in this session.|プロンプトと URL のみ。素材はセッションに残ります。|Incluye prompts y enlaces. No incluye archivos.|Inclut les prompts et liens, sans fichiers.|Mit Prompts und Links, ohne Mediendateien.|С запросами и ссылками, без файлов.|Inclui prompts e links, sem arquivos.
shortcuts|快捷键与操作|Keyboard & mouse|ショートカットと操作|Teclado y ratón|Clavier et souris|Tastatur und Maus|Клавиши и мышь|Teclado e mouse
zoom|以光标为中心缩放|Zoom at cursor|カーソル位置で拡大縮小|Zoom en el cursor|Zoom sur le pointeur|Am Zeiger zoomen|Масштаб у курсора|Zoom no cursor
wheel|滚轮|Wheel|ホイール|Rueda|Molette|Mausrad|Колесо|Roda
drag|拖动|Drag|ドラッグ|Arrastrar|Glisser|Ziehen|Тянуть|Arrastar
marquee|框选节点|Box select|範囲選択|Seleccionar área|Sélection par zone|Rahmenauswahl|Рамка выделения|Selecionar área
multi|多选|Multi-select|複数選択|Selección múltiple|Sélection multiple|Mehrfachauswahl|Множественный выбор|Seleção múltipla
click|单击|Click|クリック|Clic|Clic|Klick|Щелчок|Clique
linkHint|拖动同色端口连线，拖向空白处可新建节点|Drag between matching ports, or drop on empty space to add a node.|同色の端子を接続。空白へドラッグするとノードを追加できます。|Une puertos del mismo color o suelta en el fondo para crear un nodo.|Reliez les ports de même couleur ou déposez dans le vide pour créer un nœud.|Gleichfarbige Anschlüsse verbinden oder ins Leere ziehen, um Knoten anzulegen.|Соедините разъёмы одного цвета или тяните на фон для создания узла.|Conecte portas da mesma cor ou solte no fundo para criar um nó.
redHint|红色虚线表示输入失效，切回兼容的模型即可恢复|Red dashed links are inactive. Choose a compatible model to restore them.|赤い破線は無効です。対応モデルで復元できます。|Los enlaces rojos se reactivan al elegir un modelo compatible.|Un modèle compatible réactive les liens rouges en pointillés.|Rote gestrichelte Verbindungen werden mit passendem Modell wieder aktiv.|Красный пунктир неактивен. Выберите совместимую модель.|Linhas vermelhas voltam a funcionar com um modelo compatível.
loading|正在加载画布…|Loading canvas…|読み込み中…|Cargando…|Chargement…|Wird geladen…|Загрузка…|Carregando…
missing|需要安装前置插件 dsh-mo-anything|Install the dsh-mo-anything plugin|dsh-mo-anything が必要です|Instala dsh-mo-anything|Installez dsh-mo-anything|dsh-mo-anything installieren|Установите dsh-mo-anything|Instale dsh-mo-anything
upgrade|请将 dsh-mo-anything 更新至 0.5.0 或更高版本|Update dsh-mo-anything to 0.5.0 or later|dsh-mo-anything を 0.5.0 以降に更新してください|Actualiza dsh-mo-anything a 0.5.0 o posterior|Mettez à jour dsh-mo-anything vers 0.5.0 ou plus|dsh-mo-anything auf 0.5.0 oder neuer aktualisieren|Обновите dsh-mo-anything до 0.5.0 или новее|Atualize dsh-mo-anything para 0.5.0 ou superior
missingHint|在同一 DSH 配置中启用 Anything，再到设置中添加多媒体模型。|Enable Anything in the same DSH profile, then add a media model in Settings.|同じ DSH プロファイルで Anything を有効にし、設定でモデルを追加します。|Activa Anything en el mismo perfil y añade un modelo en Ajustes.|Activez Anything dans le même profil DSH et ajoutez un modèle dans Réglages.|Anything im selben DSH-Profil aktivieren und ein Medienmodell hinzufügen.|Включите Anything в этом профиле DSH и добавьте модель в настройках.|Ative Anything no mesmo perfil DSH e adicione um modelo em Configurações.
noModels|请先在 Anything 中配置多媒体模型|Configure media models in Anything|Anything でメディアモデルを設定してください|Configura modelos en Anything|Configurez des modèles dans Anything|Medienmodelle in Anything einrichten|Настройте модели в Anything|Configure modelos no Anything
retry|重新检查|Check again|再確認|Volver a comprobar|Vérifier à nouveau|Erneut prüfen|Проверить снова|Verificar novamente
modelMissing|请选择可用的模型|Select an available model|利用可能なモデルを選択|Elige un modelo disponible|Choisissez un modèle disponible|Verfügbares Modell wählen|Выберите доступную модель|Escolha um modelo disponível
presetMissing|预设已移除，请重新选择|Preset removed. Choose another.|プリセットを選び直してください|Elige otro preajuste.|Choisissez un autre préréglage.|Andere Vorlage wählen.|Выберите другой шаблон.|Escolha outra predefinição.
unsupported|当前设置未开放该输入|This input is disabled in the current settings.|現在の設定ではこの入力は無効です|Entrada desactivada en los ajustes.|Entrée désactivée dans les réglages.|Eingang derzeit deaktiviert.|Этот вход отключён в настройках.|Entrada desativada nos ajustes.
wrongType|请连接相同类型的输入与输出|Connect matching input and output types.|同じ種類の端子を接続してください|Conecta tipos iguales.|Reliez des types identiques.|Gleiche Typen verbinden.|Соедините одинаковые типы.|Conecte tipos iguais.
duplicateLink|此连接已存在|Already connected.|接続済みです|Ya conectado.|Déjà connecté.|Bereits verbunden.|Уже подключено.|Já conectado.
cycle|连接会形成循环|This would create a loop.|循環接続はできません|Esto crearía un ciclo.|Cela créerait une boucle.|Verbindung würde Kreis bilden.|Связь создаёт цикл.|Isso criaria um ciclo.
badCount|参考数量不符合模型要求|Check the required reference count.|参照素材の数を確認してください|Revisa el número de referencias.|Vérifiez le nombre de références.|Anzahl der Referenzen prüfen.|Проверьте число материалов.|Verifique a quantidade de referências.
badMode|参考图用途与模型或视频输入不兼容|Incompatible image role or video input.|画像の用途と動画入力が合いません|Función de imagen incompatible.|Rôle d’image incompatible.|Unpassende Bildfunktion.|Несовместимая роль изображения.|Função de imagem incompatível.
badOption|请检查节点参数|Check node settings.|ノード設定を確認してください|Revisa los ajustes.|Vérifiez les paramètres.|Knoteneinstellungen prüfen.|Проверьте параметры.|Verifique os parâmetros.
referenceRequired|模型需要参考素材|This model requires a reference.|参照素材が必要です|Se necesita una referencia.|Référence nécessaire.|Referenz erforderlich.|Нужен исходный материал.|É preciso uma referência.
urlOnly|此输入仅接受链接|This input requires a URL.|URL のみ対応します|Se requiere una URL.|URL nécessaire.|URL erforderlich.|Нужна ссылка.|É necessário um link.
badUrl|素材链接无效或不受支持|Invalid or unsupported URL.|URL が無効または非対応です|URL no válida.|URL incompatible ou invalide.|Ungültige oder nicht unterstützte URL.|Неподдерживаемая ссылка.|Link inválido ou incompatível.
emptyPrompt|请填写提示词|Enter a prompt.|プロンプトを入力してください|Escribe un prompt.|Ajoutez un prompt.|Prompt eingeben.|Введите запрос.|Escreva um prompt.
emptySource|请补充上游素材或文字|Complete the connected source.|入力素材またはテキストを追加してください|Completa el recurso de entrada.|Complétez la source reliée.|Quelle vervollständigen.|Заполните входной узел.|Preencha a fonte conectada.
badReference|素材格式不受支持|Unsupported media format.|未対応の素材形式です|Formato no compatible.|Format incompatible.|Format nicht unterstützt.|Формат не поддерживается.|Formato incompatível.
badGraph|工作流格式错误或包含循环|Invalid workflow or cyclic links.|ワークフローが無効または循環しています|Flujo no válido o cíclico.|Flux incorrect ou cyclique.|Ungültiger Ablauf oder Kreis.|Ошибка схемы или цикл.|Fluxo inválido ou cíclico.
tooLarge|文件、文字或画布超出大小限制|File, text or canvas exceeds the limit.|サイズ制限を超えています|Se superó el límite de tamaño.|Taille limite dépassée.|Größenlimit überschritten.|Превышен лимит размера.|Limite de tamanho excedido.
noSession|请先打开对话|Open a conversation first.|会話を開いてください|Abre una conversación.|Ouvrez une conversation.|Unterhaltung öffnen.|Откройте диалог.|Abra uma conversa.
noAI|请在 DSH 中配置默认对话模型|Set a default chat model in DSH.|DSH で既定の会話モデルを設定してください|Configura un modelo de chat en DSH.|Définissez un modèle de chat DSH.|Standard-Chatmodell in DSH einrichten.|Настройте модель чата DSH.|Defina um modelo de conversa no DSH.
aiFailed|优化未完成，原文已保留|Refinement failed. Original kept.|最適化できません。原文を保持しました|No se pudo mejorar. Se conservó el original.|Échec. Texte original conservé.|Optimierung fehlgeschlagen. Original bleibt.|Ошибка улучшения. Исходный текст сохранён.|Falha na otimização. Original preservado.
fileMissing|素材已丢失，请重新导入或生成|File missing. Import or generate it again.|素材がありません。再読み込みまたは再生成してください|Falta el archivo. Vuelve a importarlo o generarlo.|Fichier absent. Importez-le ou régénérez-le.|Datei fehlt. Erneut importieren oder erzeugen.|Файл не найден. Загрузите или создайте заново.|Arquivo ausente. Importe ou gere novamente.
forbidden|需要 DSH 所有者权限|DSH owner access required.|DSH 所有者の権限が必要です|Se requiere acceso de propietario.|Accès propriétaire requis.|DSH-Inhaberzugriff erforderlich.|Нужны права владельца DSH.|É preciso acesso de proprietário.
conflict|其他窗口已保存新版本。请先导出本地工作流再重新加载。|Another window saved changes. Export your copy before reloading.|別の画面で保存済みです。書き出してから再読み込みしてください。|Otra ventana guardó cambios. Exporta antes de recargar.|Modifié ailleurs. Exportez avant de recharger.|Anderes Fenster hat gespeichert. Vor dem Neuladen exportieren.|Изменено в другом окне. Экспортируйте перед обновлением.|Outra janela salvou. Exporte antes de recarregar.
reload|重新加载|Reload|再読み込み|Recargar|Recharger|Neu laden|Перезагрузить|Recarregar
loadFailed|无法读取画布|Cannot load canvas.|読み込みに失敗しました|No se pudo cargar.|Chargement impossible.|Laden fehlgeschlagen.|Не удалось загрузить.|Falha ao carregar.
saveFailed|保存失败，点击重试|Save failed. Click to retry.|保存失敗。クリックして再試行|Error al guardar. Reintentar.|Échec d’enregistrement. Réessayer.|Speichern fehlgeschlagen. Erneut versuchen.|Не сохранено. Нажмите для повтора.|Falha ao salvar. Tentar novamente.
requestFailed|无法连接画布服务，请检查 DSH|Check the connection to DSH.|DSH への接続を確認してください|Revisa la conexión a DSH.|Vérifiez la connexion DSH.|DSH-Verbindung prüfen.|Проверьте соединение с DSH.|Verifique a conexão ao DSH.
busy|任务较多，请稍后再试|Too many jobs. Try later.|処理中です。後でお試しください|Demasiadas tareas. Inténtalo más tarde.|Trop de tâches. Réessayez plus tard.|Zu viele Aufträge. Später versuchen.|Слишком много заданий. Повторите позже.|Muitas tarefas. Tente mais tarde.
jobMissing|找不到任务，请先核对服务商记录|Job not found. Check the provider before retrying.|ジョブが見つかりません。提供元の履歴を確認してください|Tarea ausente. Revisa el proveedor.|Tâche absente. Vérifiez chez le fournisseur.|Auftrag fehlt. Anbieter prüfen.|Задача не найдена. Проверьте провайдера.|Tarefa ausente. Verifique o provedor.
generateFailed|生成失败，请检查模型设置和凭据|Generation failed. Check model settings and credentials.|生成失敗。モデル設定と認証情報を確認してください|Error al generar. Revisa el modelo y las credenciales.|Échec de génération. Vérifiez le modèle et les identifiants.|Erzeugung fehlgeschlagen. Modell und Zugangsdaten prüfen.|Ошибка генерации. Проверьте настройки и ключи.|Falha ao gerar. Verifique o modelo e as credenciais.
uncertain|提交状态未确认，请先到服务商核对，避免重复计费|Status unknown. Check the provider before retrying to avoid duplicate charges.|状態不明。二重課金を防ぐため提供元を確認してください|Estado incierto. Consulta al proveedor antes de repetir.|État inconnu. Vérifiez avant de relancer pour éviter une double facturation.|Status unklar. Vor erneutem Start Anbieter prüfen.|Статус неизвестен. Перед повтором проверьте провайдера.|Estado incerto. Verifique o provedor antes de repetir.
toolbar|画布工具栏|Canvas tools|キャンバスツール|Herramientas|Outils du canevas|Werkzeuge|Инструменты|Ferramentas
limit|数量上限|Maximum inputs|入力上限|Máximo|Maximum|Maximum|Максимум|Máximo
required|需要|Required|必要|Obligatorio|Requis|Erforderlich|Требуется|Obrigatório
drop|松开以添加素材|Drop to add media|ドロップして素材を追加|Soltar para añadir|Déposer pour ajouter|Zum Hinzufügen ablegen|Отпустите для добавления|Solte para adicionar
recovered|已找回生成结果，后续节点可手动运行|Result restored. Run downstream nodes when ready.|結果を復元しました。後続ノードは手動で実行できます|Resultado recuperado. Ejecuta los siguientes nodos cuando quieras.|Résultat récupéré. Lancez les nœuds suivants à votre rythme.|Ergebnis wiederhergestellt. Folgeknoten bei Bedarf starten.|Результат восстановлен. Следующие узлы можно запустить вручную.|Resultado recuperado. Execute os próximos nós quando quiser.
jobChanged|画布已更改，未覆盖当前结果。请先核对服务商记录|The canvas changed. Current results kept. Check the provider before retrying.|キャンバス変更のため上書きしません。再実行前に提供元を確認してください|El lienzo cambió. Resultados conservados. Comprueba el proveedor antes de repetir.|Canevas modifié. Résultats conservés. Vérifiez auprès du fournisseur avant de relancer.|Leinwand geändert. Ergebnisse behalten. Vor erneutem Start Anbieter prüfen.|Холст изменён. Результаты сохранены. Перед повтором проверьте статус у провайдера.|Tela alterada. Resultados mantidos. Confira o provedor antes de repetir.
connect|连接|Connect|接続|Conectar|Relier|Verbinden|Соединить|Conectar
clear|清空画布|Clear canvas|すべて消去|Vaciar lienzo|Effacer le canevas|Leinwand leeren|Очистить холст|Limpar tela
clearHint|移除所有节点和连线？可通过撤销恢复。|Remove all nodes and links? You can undo this.|すべてのノードと接続を削除しますか？元に戻せます。|¿Quitar todos los nodos y enlaces? Se puede deshacer.|Supprimer tous les nœuds et liens ? Action réversible.|Alle Knoten und Verbindungen entfernen? Rückgängig möglich.|Удалить все узлы и связи? Можно отменить.|Remover todos os nós e conexões? É possível desfazer.`;
export const messages = Object.fromEntries(languages.map(lang => [lang, {}]));
for (const row of rows.split('\n')) {
  const [key, ...translations] = row.split('|');
  if (translations.length !== languages.length || translations.some(value => !value.trim()) || Object.hasOwn(messages.en, key)) {
    throw new Error('Invalid translation: ' + key);
  }
  languages.forEach((lang, i) => { messages[lang][key] = translations[i]; });
}
