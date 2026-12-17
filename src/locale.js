// DSH built-in locales, one complete row per UI string.
import { LANGUAGES as languages } from '../lib/terms.js';
import { templateRows } from '../lib/template-list.js';
import { termsRows } from './agreement-strings.js';
const rows = `tab|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas
language|zh|en|ja|es|fr|de|ru|pt
${termsRows}
numberBoolean|数字转布尔|Number to boolean|数値から真偽値|Número a booleano|Nombre en booléen|Zahl in Wahrheitswert|Число в логику|Número em booleano
booleanNumber|布尔转数字|Boolean to number|真偽値から数値|Booleano a número|Booléen en nombre|Wahrheitswert in Zahl|Логика в число|Booleano em número
textBoolean|文本转布尔|Text to boolean|テキストから真偽値|Texto a booleano|Texte en booléen|Text in Wahrheitswert|Текст в логику|Texto em booleano
variables|变量|Variables|変数|Variables|Variables|Variablen|Переменные|Variáveis
localVariables|局部变量|Local variables|ローカル変数|Variables locales|Variables locales|Lokale Variablen|Локальные переменные|Variáveis locais
varText|文本变量|Text variable|テキスト変数|Variable de texto|Variable de texte|Textvariable|Текстовая переменная|Variável de texto
varNumber|数字变量|Number variable|数値変数|Variable numérica|Variable numérique|Zahlenvariable|Числовая переменная|Variável numérica
varBoolean|布尔变量|Boolean variable|真偽値変数|Variable booleana|Variable booléenne|Boolesche Variable|Логическая переменная|Variável booleana
varImage|图片变量|Image variable|画像変数|Variable de imagen|Variable d’image|Bildvariable|Переменная изображения|Variável de imagem
varAudio|音频变量|Audio variable|音声変数|Variable de audio|Variable audio|Audiovariable|Переменная аудио|Variável de áudio
varVideo|视频变量|Video variable|動画変数|Variable de vídeo|Variable vidéo|Videovariable|Переменная видео|Variável de vídeo
newTypedLocalVariable|新建{type}局部变量|New local variable · {type}|{type}のローカル変数を作成|Nueva variable local · {type}|Nouvelle variable locale · {type}|Neue lokale Variable · {type}|Новая локальная переменная · {type}|Nova variável local · {type}
newTypedVariable|新建{type}|New {type}|{type}を作成|Crear {type}|Créer une {type}|{type} erstellen|Создать · {type}|Criar {type}
readNamed|读取 {name}|Read {name}|{name} を取得|Leer {name}|Lire {name}|{name} lesen|Читать {name}|Ler {name}
writeNamed|编辑 {name}|Set {name}|{name} を設定|Asignar {name}|Définir {name}|{name} setzen|Задать {name}|Definir {name}
variableSettings|变量设置|Variable settings|変数の設定|Ajustes de variable|Paramètres de variable|Variableneinstellungen|Настройка переменной|Configurar variável
variableName|变量名称|Variable name|変数名|Nombre de variable|Nom de la variable|Variablenname|Имя переменной|Nome da variável
variableType|变量类型|Variable type|変数の型|Tipo de variable|Type de variable|Variablentyp|Тип переменной|Tipo de variável
variableInUse|变量已被引用，移除相关读写节点后可改类型|Remove readers and setters before changing the type.|型の変更前に読み書きノードを削除してください|Quita los nodos de lectura y asignación para cambiar el tipo.|Retirer les nœuds de lecture et d’écriture avant de changer de type.|Vor dem Typwechsel Lese- und Schreibknoten entfernen.|Удалите узлы чтения и записи, чтобы изменить тип.|Remova os nós de leitura e escrita antes de trocar o tipo.
separatedVariables|已拆分旧画布的变量。需要写入的步骤请从 Start 接线。|Variables were separated. Connect writes to Start in the desired order.|変数を分離しました。代入は Start から順に接続してください。|Variables separadas. Conecta las asignaciones desde Start en el orden deseado.|Variables séparées. Reliez les affectations depuis Start dans l’ordre voulu.|Variablen getrennt. Zuweisungen ab Start in der gewünschten Reihenfolge verbinden.|Переменные отделены. Соедините присваивания по порядку от Start.|Variáveis separadas. Conecte as atribuições a partir de Start na ordem desejada.
undefinedValue|未定义|Undefined|未定義|Sin definir|Non définie|Nicht definiert|Не определено|Indefinido
deleteVariable|删除变量|Delete variable|変数を削除|Eliminar variable|Supprimer la variable|Variable löschen|Удалить переменную|Excluir variável
deleteVariableHint|删除此变量？相关的读取和赋值节点需要重新选择变量。可撤销。|Delete this variable? Its readers and setters will need another variable. This can be undone.|変数を削除しますか？読み書きノードでは変数の再選択が必要です。元に戻せます。|¿Eliminar esta variable? Los nodos que la usaban tendrán que elegir otra. Se puede deshacer.|Supprimer la variable ? Les nœuds devront en choisir une autre. Action réversible.|Variable löschen? Betroffene Knoten benötigen eine neue Variable. Rückgängig möglich.|Удалить переменную? Узлам понадобится другая переменная. Можно отменить.|Excluir esta variável? Os nós precisarão de outra variável. É possível desfazer.
useInitial|设置初始值|Set initial value|初期値を設定|Definir valor inicial|Définir la valeur initiale|Anfangswert festlegen|Задать начальное значение|Definir valor inicial
exec|执行|Execution|実行|Ejecución|Exécution|Ausführung|Выполнение|Execução
execHint|从 Start 的白色箭头拉线，按顺序连接赋值、生成或子工作流节点|Connect the white arrow on Start to setters, tasks or subworkflows in order.|Start の白い矢印から、代入・生成・サブフローの順序をつなぎます|Conecta la flecha blanca de Start a asignaciones, tareas o subflujos en orden.|Relier la flèche blanche de Start aux affectations, tâches ou sous-flux dans l’ordre.|Den weißen Pfeil von Start der Reihe nach mit Zuweisungen, Aufgaben oder Unterabläufen verbinden.|Соедините белую стрелку Start с присваиваниями, задачами и подпроцессами по порядку.|Ligue a seta branca de Start às atribuições, tarefas ou subfluxos na ordem desejada.
runStart|从 Start 运行|Run from Start|Start から実行|Ejecutar desde Start|Exécuter depuis Start|Ab Start ausführen|Запустить от Start|Executar do Start
execOccupied|此执行端口已有连线，按 Alt 单击可断开|Execution pin occupied. Alt-click to disconnect.|実行端子は接続済みです。Alt＋クリックで切断|Puerto de ejecución ocupado. Alt + clic para desconectar.|Port d’exécution occupé. Alt + clic pour déconnecter.|Ausführungsanschluss belegt. Alt-Klick zum Trennen.|Разъём выполнения занят. Alt + щелчок отключает связь.|Porta de execução ocupada. Alt + clique para desconectar.
assignmentOrder|请检查执行线，先运行提供此值的节点|Check the execution order. Run the step that supplies this value first.|実行順を確認し、この値を渡すノードを先に実行してください|Revisa el orden. Ejecuta primero el nodo que da este valor.|Vérifier l’ordre. Exécuter d’abord le nœud qui fournit cette valeur.|Reihenfolge prüfen. Zuerst den Knoten ausführen, der diesen Wert liefert.|Проверьте порядок. Сначала выполните узел, который передаёт значение.|Confira a ordem. Execute primeiro o nó que fornece o valor.
splitLocal|请一起选中此局部变量的所有读写节点，或通过子工作流端口传递值|Select all readers and setters of this local variable, or pass its value through a port.|このローカル変数の読み書きノードをすべて選択するか、ポートで値を渡してください|Selecciona todos los nodos de esta variable local o pasa su valor por un puerto.|Sélectionner toutes les lectures et écritures de cette variable locale ou passer sa valeur par un port.|Alle Lese- und Schreibknoten der lokalen Variable auswählen oder den Wert über einen Anschluss übergeben.|Выберите все узлы этой локальной переменной или передайте её значение через порт.|Selecione todos os nós dessa variável local ou passe o valor por uma porta.
detachedWrite|未接入 Start|Not connected to Start|Start に未接続|Sin conexión a Start|Non relié à Start|Nicht mit Start verbunden|Нет связи со Start|Sem conexão com Start
assignValue|赋值|Set value|代入|Asignar|Affecter|Wert setzen|Присвоить|Atribuir
variableInput|连接素材|Connect media|素材を接続|Conectar recurso|Relier un média|Medien verbinden|Подключите медиа|Conectar mídia
newVarHint|点名称管理变量，拖到画布或点省略号选择读取或编辑|Click the name for settings. Drag to the canvas or use the menu to read or set.|名前をクリックして設定。ドラッグまたはメニューで読み書きします|Pulsa el nombre para configurar. Arrastra o abre el menú para leer o asignar.|Cliquer sur le nom pour configurer. Glisser ou ouvrir le menu pour lire ou écrire.|Name für Einstellungen anklicken. Zum Lesen oder Setzen ziehen oder Menü öffnen.|Нажмите на имя для настройки. Перетащите или откройте меню для чтения или записи.|Clique no nome para configurar. Arraste ou abra o menu para ler ou atribuir.
varEnum|枚举变量|Enum variable|列挙型変数|Variable de enumeración|Variable énumérée|Aufzählungsvariable|Переменная перечисления|Variável de enumeração
value|值|Value|値|Valor|Valeur|Wert|Значение|Valor
directValue|直接赋值|Direct|直接指定|Directo|Directe|Direkt|Прямое|Direto
conditionalValue|条件赋值|Conditional|条件指定|Condicional|Conditionnelle|Bedingt|По условию|Condicional
promoteVariable|提升为变量|Promote to variable|変数に昇格|Convertir en variable|Convertir en variable|In Variable umwandeln|Создать переменную|Converter em variável
readVariable|读取变量|Read variable|変数を取得|Leer variable|Lire la variable|Variable lesen|Читать переменную|Ler variável
addVariable|新建变量|New variable|変数を作成|Nueva variable|Nouvelle variable|Neue Variable|Новая переменная|Nova variável
locateVariable|定位变量|Go to definition|定義に移動|Ir a la definición|Accéder à la définition|Zur Definition|К определению|Ir para a definição
missingVariable|变量已移除，请重新选择|Variable removed. Select a replacement.|変数が削除されました。再選択してください。|Variable eliminada. Elige otra.|Variable supprimée. En choisir une autre.|Variable entfernt. Andere auswählen.|Переменная удалена. Выберите другую.|Variável removida. Selecione outra.
duplicateVariable|请填写名称，同一范围内不能重名|Enter a unique name in this scope.|同じ範囲内で一意の名前を入力してください。|Asigna un nombre único en este ámbito.|Choisir un nom unique dans cette portée.|Eindeutigen Namen im Bereich eingeben.|Укажите уникальное имя в этой области.|Use um nome único neste escopo.
lockMode|请先断开条件和假分支的连线|Disconnect the condition and false branch first.|条件と偽の接続を先に外してください。|Desconecta la condición y la rama falsa.|Déconnecter la condition et la branche fausse.|Zuerst Bedingung und Falsch-Zweig trennen.|Сначала отключите условие и ветвь «Ложь».|Desconecte a condição e o ramo falso.
mainCanvas|主画布|Main canvas|メインキャンバス|Lienzo principal|Canevas principal|Hauptfläche|Основной холст|Tela principal
subflow|子工作流|Subworkflow|サブワークフロー|Subflujo|Sous-flux|Teilworkflow|Подпроцесс|Subfluxo
subflows|子工作流|Subworkflows|サブワークフロー|Subflujos|Sous-flux|Teilworkflows|Подпроцессы|Subfluxos
newFlow|新建子工作流|New subworkflow|サブワークフローを作成|Nuevo subflujo|Nouveau sous-flux|Neuer Teilworkflow|Новый подпроцесс|Novo subfluxo
foldFlow|折叠为子工作流|Collapse to subworkflow|サブワークフローにまとめる|Agrupar en un subflujo|Regrouper en sous-flux|Als Teilworkflow gruppieren|Свернуть в подпроцесс|Agrupar em subfluxo
openFlow|打开子工作流|Open subworkflow|サブワークフローを開く|Abrir subflujo|Ouvrir le sous-flux|Teilworkflow öffnen|Открыть подпроцесс|Abrir subfluxo
callFlow|添加调用节点|Add a call|呼び出しを追加|Añadir llamada|Ajouter un appel|Aufruf hinzufügen|Добавить вызов|Adicionar chamada
flowSettings|名称与接口|Name and ports|名前とポート|Nombre y puertos|Nom et ports|Name und Anschlüsse|Имя и порты|Nome e portas
flowName|子工作流名称|Subworkflow name|サブワークフロー名|Nombre del subflujo|Nom du sous-flux|Name des Teilworkflows|Имя подпроцесса|Nome do subfluxo
portName|端口名称|Port name|ポート名|Nombre del puerto|Nom du port|Anschlussname|Имя порта|Nome da porta
portType|端口类型|Port type|ポートの型|Tipo de puerto|Type de port|Anschlusstyp|Тип порта|Tipo de porta
addPort|添加端口|Add port|ポートを追加|Añadir puerto|Ajouter un port|Anschluss hinzufügen|Добавить порт|Adicionar porta
start|Start|Start|Start|Start|Start|Start|Start|Start
return|返回|Return|戻り値|Retorno|Retour|Rückgabe|Возврат|Retorno
flow|子工作流|Subworkflow|サブワークフロー|Subflujo|Sous-flux|Teilworkflow|Подпроцесс|Subfluxo
library|变量与子工作流|Variables and subworkflows|変数とサブワークフロー|Variables y subflujos|Variables et sous-flux|Variablen und Teilworkflows|Переменные и подпроцессы|Variáveis e subfluxos
showLibrary|展开侧栏|Show sidebar|サイドバーを開く|Mostrar panel|Afficher le panneau|Seitenleiste öffnen|Развернуть панель|Mostrar painel
hideLibrary|收起侧栏|Hide sidebar|サイドバーを閉じる|Ocultar panel|Masquer le panneau|Seitenleiste schließen|Свернуть панель|Ocultar painel
emptyVariables|点 ＋ 新建，或从端口拉线创建|Use + or right-click a port to create a variable.|＋ またはポートを右クリックして作成|Usa + o haz clic derecho en un puerto.|Utiliser + ou le clic droit sur un port.|Mit + oder Rechtsklick auf einen Anschluss erstellen.|Нажмите + или щёлкните порт правой кнопкой.|Use + ou clique com o botão direito em uma porta.
emptyFlows|点 + 新建，或选中节点按 Ctrl + G|Use + or select nodes and press Ctrl + G.|＋ またはノードを選択して Ctrl + G|Usa + o selecciona nodos y pulsa Ctrl + G.|Utiliser + ou sélectionner des nœuds et appuyer sur Ctrl + G.|Mit + oder Auswahl und Strg + G erstellen.|Нажмите + или выделите узлы и нажмите Ctrl + G.|Use + ou selecione nós e pressione Ctrl + G.
selectNodes|请先选择要折叠的节点|Select nodes to collapse first.|まとめるノードを選択してください。|Selecciona los nodos para agrupar.|Sélectionner les nœuds à regrouper.|Zuerst Knoten auswählen.|Сначала выберите узлы.|Selecione os nós primeiro.
splitSelection|选区折叠后会形成回路，请一并选中中间的节点|Include the intervening nodes to avoid a loop.|ループを避けるため中間ノードも選択してください。|Incluye los nodos intermedios para evitar un ciclo.|Inclure les nœuds intermédiaires pour éviter une boucle.|Zwischenknoten einschließen, um Schleifen zu vermeiden.|Включите промежуточные узлы, чтобы избежать цикла.|Inclua os nós intermediários para evitar um ciclo.
missingOutput|请连接返回节点的输出值|Connect the missing value to Return.|戻り値を接続してください。|Conecta el valor de retorno.|Connecter la valeur de retour.|Rückgabewert verbinden.|Подключите возвращаемое значение.|Conecte o valor de retorno.
recursiveFlow|子工作流不能直接或间接调用自身|A subworkflow cannot call itself, even indirectly.|直接または間接的な自己呼び出しはできません。|Un subflujo no puede llamarse a sí mismo.|Un sous-flux ne peut pas s’appeler lui-même.|Ein Teilworkflow darf sich nicht selbst aufrufen.|Подпроцесс не может вызывать сам себя.|Um subfluxo não pode chamar a si mesmo.
flowLimit|端口数量、嵌套层数或展开后的节点数量超出上限|Too many ports, nested calls or expanded nodes.|ポート数、呼び出し階層または展開後のノード数が上限を超えました。|Demasiados puertos, niveles o nodos.|Trop de ports, de niveaux ou de nœuds.|Zu viele Anschlüsse, Ebenen oder Knoten.|Слишком много портов, уровней или узлов.|Muitas portas, níveis ou nós.
flowInUse|请先移除引用此子工作流的调用节点|Remove calls to this subworkflow first.|先にこの呼び出しを削除してください。|Elimina antes las llamadas a este subflujo.|Supprimer les appels à ce sous-flux.|Zuerst die Aufrufe entfernen.|Сначала удалите вызовы подпроцесса.|Remova as chamadas a este subfluxo primeiro.
deleteFlow|删除子工作流|Delete subworkflow|サブワークフローを削除|Eliminar subflujo|Supprimer le sous-flux|Teilworkflow löschen|Удалить подпроцесс|Excluir subfluxo
deleteFlowHint|删除此子工作流和其中的节点？此操作可撤销。|Delete this subworkflow and its contents? This can be undone.|このサブワークフローと内容を削除しますか？元に戻せます。|¿Eliminar el subflujo y su contenido? Se puede deshacer.|Supprimer le sous-flux et son contenu ? Action annulable.|Teilworkflow und Inhalt löschen? Rückgängig möglich.|Удалить подпроцесс и его содержимое? Можно отменить.|Excluir este subfluxo e seu conteúdo? É possível desfazer.
lostWires|再次确认后将移除受影响的连线|Confirm again to remove affected wires|もう一度確定すると対象の接続が削除されます|Confirma para quitar los enlaces afectados|Confirmer pour supprimer les liens concernés|Erneut bestätigen, um betroffene Verbindungen zu lösen|Подтвердите удаление затронутых связей|Confirme novamente para remover as ligações afetadas
flowDefault|默认值|Default value|既定値|Valor predeterminado|Valeur par défaut|Standardwert|Значение по умолчанию|Valor padrão
flowHint|输入从 Start 引出，输出连到返回节点。修改接口会同步到所有调用处。|Wire inputs from Start and outputs into Return. Port edits update all calls.|入力は Start から、出力は戻り値へ接続します。変更は全呼び出しに反映されます。|Conecta las entradas desde Start y las salidas a Retorno. Los cambios se aplican a todas las llamadas.|Relier les entrées depuis Start et les sorties au retour. Les changements affectent tous les appels.|Eingänge ab Start, Ausgänge an Rückgabe verbinden. Änderungen gelten für alle Aufrufe.|Соедините входы со Start, а выходы с узлом возврата. Изменения касаются всех вызовов.|Conecte as entradas de Start e as saídas ao retorno. As mudanças valem para todas as chamadas.
conditions|条件选择|Conditions|条件分岐|Condiciones|Conditions|Bedingungen|Условия|Condições
addOperand|添加输入|Add input|入力を追加|Añadir entrada|Ajouter une entrée|Eingang hinzufügen|Добавить вход|Adicionar entrada
sum|加法|Add|加算|Sumar|Addition|Addition|Сложение|Somar
subtract|减法|Subtract|減算|Restar|Soustraction|Subtraktion|Вычитание|Subtrair
multiply|乘法|Multiply|乗算|Multiplicar|Multiplication|Multiplikation|Умножение|Multiplicar
divide|除法|Divide|除算|Dividir|Division|Division|Деление|Dividir
modulo|取余|Remainder|剰余|Resto|Reste|Rest|Остаток|Resto
power|乘方|Power|べき乗|Potencia|Puissance|Potenz|Степень|Potência
greater|大于|Greater than|より大きい|Mayor que|Supérieur à|Größer als|Больше|Maior que
greaterEqual|大于等于|Greater or equal|以上|Mayor o igual|Supérieur ou égal|Größer gleich|Больше или равно|Maior ou igual
less|小于|Less than|より小さい|Menor que|Inférieur à|Kleiner als|Меньше|Menor que
lessEqual|小于等于|Less or equal|以下|Menor o igual|Inférieur ou égal|Kleiner gleich|Меньше или равно|Menor ou igual
equal|等于|Equal|等しい|Igual|Égal|Gleich|Равно|Igual
notEqual|不等于|Not equal|等しくない|Distinto|Différent|Ungleich|Не равно|Diferente
nand|与非|Not AND|否定論理積|NO Y|NON ET|NICHT UND|И-НЕ|NÃO E
nor|或非|Not OR|否定論理和|NO O|NON OU|NICHT ODER|ИЛИ-НЕ|NÃO OU
xnor|同或|Equivalence|否定排他的論理和|Equivalencia|Équivalence|Äquivalenz|Эквивалентность|Equivalência
number|数字|Number|数値|Número|Nombre|Zahl|Число|Número
boolean|布尔|Boolean|真偽値|Booleano|Booléen|Wahrheitswert|Логический|Booleano
enum|枚举|Enum|列挙値|Enumeración|Énumération|Auswahl|Перечисление|Enumeração
numberCompare|数字比较|Compare numbers|数値比較|Comparar números|Comparer des nombres|Zahlen vergleichen|Сравнение чисел|Comparar números
logic|布尔运算|Boolean logic|論理演算|Lógica booleana|Logique booléenne|Boolesche Logik|Логические операции|Lógica booleana
and|与|AND|論理積 AND|Y · AND|ET · AND|UND · AND|И · AND|E · AND
or|或|OR|論理和 OR|O · OR|OU · OR|ODER · OR|ИЛИ · OR|OU · OR
not|取反|Negate|否定|Negación|Négation|Negation|Отрицание|Negar
xor|异或|Exclusive OR|排他的論理和|O exclusivo|OU exclusif|Exklusiv-ODER|Исключающее ИЛИ|OU exclusivo
true|真|True|真|Verdadero|Vrai|Wahr|Истина|Verdadeiro
false|假|False|偽|Falso|Faux|Falsch|Ложь|Falso
condition|条件|Condition|条件|Condición|Condition|Bedingung|Условие|Condição
ifTrue|为真时|If true|真の場合|Si es verdadero|Si vrai|Falls wahr|Если истина|Se verdadeiro
ifFalse|为假时|If false|偽の場合|Si es falso|Si faux|Falls falsch|Если ложь|Se falso
ifText|条件选择 · 文本|If / else · text|条件分岐 · テキスト|Condición · texto|Condition · texte|Bedingung · Text|Условие · текст|Condição · texto
ifNumber|条件选择 · 数字|If / else · number|条件分岐 · 数値|Condición · número|Condition · nombre|Bedingung · Zahl|Условие · число|Condição · número
ifBoolean|条件选择 · 布尔|If / else · boolean|条件分岐 · 真偽値|Condición · booleano|Condition · booléen|Bedingung · Wahrheitswert|Условие · логика|Condição · booleano
ifEnum|条件选择 · 枚举|If / else · enum|条件分岐 · 列挙値|Condición · enumeración|Condition · énumération|Bedingung · Auswahl|Условие · список|Condição · enumeração
toNumber|文本转数字|Text to number|テキストから数値|Texto a número|Texte en nombre|Text in Zahl|Текст в число|Texto em número
numberText|数字转文本|Number to text|数値からテキスト|Número a texto|Nombre en texte|Zahl in Text|Число в текст|Número em texto
booleanText|布尔转文本|Boolean to text|真偽値からテキスト|Booleano a texto|Booléen en texte|Wahrheitswert in Text|Логика в текст|Booleano em texto
enumTarget|模型参数|Model parameter|モデルのパラメーター|Parámetro del modelo|Paramètre du modèle|Modellparameter|Параметр модели|Parâmetro do modelo
wrongEnum|枚举仅能连接同一提供商、同一模型的同一参数|Use the same provider, model and parameter for this enum.|同じプロバイダー、モデル、項目を選択してください|Usa el mismo proveedor, modelo y parámetro.|Choisir le même fournisseur, modèle et paramètre.|Anbieter, Modell und Parameter müssen übereinstimmen.|Нужны те же поставщик, модель и параметр.|Use o mesmo provedor, modelo e parâmetro.
missingEnum|模型参数不可用，请检查模型配置|Parameter unavailable. Check the model settings.|モデルのパラメーター設定を確認してください|Parámetro no disponible. Revisa el modelo.|Paramètre indisponible. Vérifier le modèle.|Parameter fehlt. Modelleinstellungen prüfen.|Параметр недоступен. Проверьте настройки модели.|Parâmetro indisponível. Confira o modelo.
pendingCondition|请先运行提供条件的上游节点，再选择分支|Run the inputs to the condition first.|条件の入力元を先に実行してください|Ejecuta primero las entradas de la condición.|Exécuter d’abord les entrées de la condition.|Zuerst die Bedingung berechnen.|Сначала вычислите условие.|Execute primeiro as entradas da condição.
canvasActions|画布操作|Canvas actions|キャンバス操作|Acciones del lienzo|Actions du canevas|Leinwandaktionen|Действия с холстом|Ações da tela
backToCategories|返回分类|Back to categories|カテゴリに戻る|Volver a las categorías|Retour aux catégories|Zurück zu den Kategorien|К категориям|Voltar às categorias
categoryHint|在空白处右键或按 Shift + A，按分类添加节点，也可以直接搜索。用方向键切换，按 Enter 选择，Esc 返回。|Right-click empty space or press Shift + A to browse or search for nodes. Use the arrow keys, Enter to select and Esc to go back.|空白を右クリックするか Shift + A で、カテゴリからノードを選ぶか検索できます。矢印キーで移動、Enter で選択、Esc で戻ります。|Haz clic derecho en un espacio vacío o pulsa Mayús + A para explorar o buscar nodos. Usa las flechas, Intro para elegir y Esc para volver.|Clic droit dans une zone vide ou Maj + A pour parcourir les catégories ou chercher un nœud. Naviguez avec les flèches, validez avec Entrée et revenez avec Échap.|Rechtsklick auf eine freie Fläche oder Umschalt + A öffnet die Knotensuche und Kategorien. Mit Pfeiltasten navigieren, mit Enter auswählen und mit Esc zurückgehen.|Щёлкните правой кнопкой по пустому месту или нажмите Shift + A для поиска и выбора узлов по категориям. Стрелки перемещают фокус, Enter выбирает, Esc возвращает назад.|Clique com o botão direito em uma área vazia ou pressione Shift + A para navegar pelas categorias ou buscar nós. Use as setas, Enter para selecionar e Esc para voltar.
useHint|使用有权使用的素材，尊重他人的肖像、声音和隐私。请勿冒充他人或用于诈骗。调用模型前检查将要发送的内容，分享前检查敏感信息和 AI 标识。|Use only authorized material. Respect privacy, likeness and voice rights. Avoid impersonation and fraud. Review what goes to the model and check for sensitive data and AI labels before sharing.|利用する権利のある素材を使い、肖像・声・プライバシーを尊重してください。なりすましや詐欺に使わず、モデルへの送信内容を確認し、共有前に機密情報や AI 表示を確認してください。|Usa materiales autorizados y respeta la imagen, la voz y la privacidad de los demás. Evita la suplantación y el fraude. Revisa lo que envías al modelo y comprueba los datos sensibles y las etiquetas de IA antes de compartir.|Utilisez des contenus autorisés et respectez la vie privée, l’image et la voix d’autrui. Évitez toute usurpation ou fraude. Vérifiez les envois au modèle et, avant de partager, les données sensibles et les mentions d’IA.|Nutze nur erlaubtes Material und respektiere Privatsphäre, Bild- und Stimmrechte. Vermeide Identitätsmissbrauch und Betrug. Prüfe die Daten vor dem Senden an das Modell und vor dem Teilen auch sensible Inhalte und KI-Kennzeichnungen.|Допускается использование материалов с соответствующими правами. Уважайте частную жизнь, изображение и голос других людей. Не выдавайте себя за других и не совершайте мошенничество. Проверяйте данные для модели, а перед публикацией — личные сведения и маркировку ИИ.|Use materiais autorizados e respeite a imagem, a voz e a privacidade das pessoas. Evite fraudes e falsidade ideológica. Confira o que envia ao modelo e verifique dados sensíveis e rótulos de IA antes de compartilhar.
dataTools|数据处理|Data tools|データ処理|Datos|Traitement des données|Datenverarbeitung|Обработка данных|Dados
localMedia|本地媒体处理|Local media tools|ローカルメディア処理|Medios locales|Traitement local|Lokale Medien|Обработка медиа|Mídia local
list|逐行列表|Line list|行リスト|Lista por líneas|Liste par lignes|Zeilenliste|Список строк|Lista por linha
table|表格取值 · CSV|Table lookup · CSV|表の値を取得 · CSV|Leer tabla · CSV|Lire un tableau · CSV|Tabelle auslesen · CSV|Ячейка таблицы · CSV|Ler tabela · CSV
pickJson|JSON 提取|Extract JSON|JSON を抽出|Extraer JSON|Extraire du JSON|JSON auslesen|Извлечь из JSON|Extrair JSON
replaceText|查找替换|Find and replace|検索と置換|Buscar y reemplazar|Rechercher et remplacer|Suchen und ersetzen|Найти и заменить|Localizar e substituir
branch|文字选择 A/B|Text switch A/B|テキスト切替 A/B|Selector de texto A/B|Choix du texte A/B|Textauswahl A/B|Выбор текста A/B|Escolher texto A/B
math|数学运算|Arithmetic|算術演算|Aritmética|Arithmétique|Arithmetik|Арифметика|Aritmética
document|文稿|Document|文書|Documento|Document|Dokument|Документ|Documento
writeText|AI 写作|AI writing|AI ライティング|Redacción con IA|Rédaction IA|KI-Schreiben|Текст с ИИ|Redação com IA
resize|图片裁切与缩放|Crop and resize|切り抜きとサイズ変更|Recortar y redimensionar|Rogner et redimensionner|Zuschnitt und Größe|Обрезка и размер|Cortar e redimensionar
collage|图片拼版|Image grid|画像グリッド|Cuadrícula de imágenes|Grille d’images|Bildraster|Коллаж|Grade de imagens
compare|图片对比 A/B|Compare images A/B|画像比較 A/B|Comparar imágenes A/B|Comparer les images A/B|Bildvergleich A/B|Сравнить изображения A/B|Comparar imagens A/B
still|视频截帧|Video frame|動画のフレーム抽出|Fotograma de vídeo|Extraire une image vidéo|Videobild extrahieren|Кадр из видео|Quadro de vídeo
palette|图片取色|Extract palette|配色を抽出|Extraer paleta|Extraire la palette|Farbpalette extrahieren|Извлечь палитру|Extrair paleta
trimAudio|音频剪辑|Audio trim|音声カット|Recortar audio|Découper l’audio|Audio zuschneiden|Обрезка аудио|Cortar áudio
onePerLine|每行一项|One item per line|1 行に 1 件|Un elemento por línea|Un élément par ligne|Ein Eintrag pro Zeile|По одному на строку|Um item por linha
csvText|表格 · 首行为列名|Table with headers|先頭行は列名|Tabla con encabezado|Tableau avec en-têtes|Tabelle mit Kopfzeile|Таблица с заголовками|Tabela com cabeçalho
jsonText|JSON 内容|JSON data|JSON データ|Datos JSON|Données JSON|JSON-Daten|Данные JSON|Dados JSON
jsonPath|字段路径|Field path|フィールドパス|Ruta del campo|Chemin du champ|Feldpfad|Путь к полю|Caminho do campo
pickColumn|取第几列|Column|列|Columna|Colonne|Spalte|Столбец|Coluna
pickRow|取第几行|Row|行|Fila|Ligne|Zeile|Строка|Linha
findText|查找|Find|検索|Buscar|Rechercher|Suchen|Найти|Localizar
replaceWith|替换为|Replace with|置換後|Reemplazar por|Remplacer par|Ersetzen durch|Заменить на|Substituir por
inputA|输入 A|Input A|入力 A|Entrada A|Entrée A|Eingang A|Вход A|Entrada A
inputB|输入 B|Input B|入力 B|Entrada B|Entrée B|Eingang B|Вход B|Entrada B
branchPick|使用哪一路|Use input|使用する入力|Usar entrada|Entrée active|Eingang wählen|Выбрать вход|Usar entrada
min|最小值|Minimum|最小|Mínimo|Minimum|Minimum|Минимум|Mínimo
max|最大值|Maximum|最大|Máximo|Maximum|Maximum|Максимум|Máximo
instruction|写作要求|Instructions|指示|Instrucciones|Consignes|Anweisungen|Инструкции|Instruções
widthPx|宽度 px|Width px|幅 px|Ancho px|Largeur px|Breite px|Ширина px|Largura px
heightPx|高度 px|Height px|高さ px|Alto px|Hauteur px|Höhe px|Высота px|Altura px
sizing|适配方式|Fit|配置方法|Ajuste|Ajustement|Einpassung|Масштаб|Ajuste
cover|居中裁切|Center crop|中央で切り抜く|Recorte central|Rogner au centre|Mittig zuschneiden|Обрезать по центру|Corte central
contain|完整放入|Fit inside|全体を収める|Encajar|Afficher en entier|Einpassen|Вписать|Encaixar
stretch|拉伸填满|Stretch|引き伸ばす|Estirar|Étirer|Strecken|Растянуть|Esticar
columns|每行张数|Columns|列数|Columnas|Colonnes|Spalten|Столбцов|Colunas
tilePx|每格边长 px|Tile size px|タイル幅 px|Celda px|Case px|Kachelgröße px|Ячейка px|Célula px
gapPx|间距 px|Gap px|間隔 px|Espacio px|Écart px|Abstand px|Отступ px|Espaço px
forward|输出原图|Send original|出力する原画|Enviar original|Image à transmettre|Original ausgeben|Передать оригинал|Enviar original
second|时间点（秒）|Time (s)|位置（秒）|Tiempo (s)|Instant (s)|Position (s)|Время (с)|Instante (s)
colorCount|颜色数|Colors|色数|Colores|Couleurs|Farben|Цветов|Cores
startSec|起点（秒）|Start (s)|開始（秒）|Inicio (s)|Début (s)|Start (s)|Начало (с)|Início (s)
endSec|终点（秒，0 到末尾）|End (s, 0 to end)|終了（秒、0 で最後）|Fin (s, 0 hasta el final)|Fin (s, 0 jusqu’au bout)|Ende (s, 0 bis Ende)|Конец (с, 0 до конца)|Fim (s, 0 até o final)
volume|音量 %|Volume %|音量 %|Volumen %|Volume %|Lautstärke %|Громкость %|Volume %
fadeSec|淡入淡出（秒）|Fade in/out (s)|フェード（秒）|Fundido (s)|Fondu (s)|Blende (s)|Затухание (с)|Fade (s)
frame|注释框|Comment frame|コメント枠|Marco de comentario|Cadre de commentaire|Kommentarrahmen|Рамка комментария|Quadro de comentário
addFrame|添加注释框|Add comment frame|コメント枠を追加|Añadir marco|Ajouter un cadre|Rahmen hinzufügen|Добавить рамку|Adicionar quadro
editFrame|编辑注释框|Edit comment frame|コメント枠を編集|Editar marco|Modifier le cadre|Rahmen bearbeiten|Изменить рамку|Editar quadro
addSubtitle|添加副标题|Add subtitle|サブタイトルを追加|Añadir subtítulo|Ajouter un sous-titre|Untertitel hinzufügen|Добавить подзаголовок|Adicionar subtítulo
frameNote|写下这一组的用途、步骤或注意事项|Add a note about this group|グループの用途や手順を入力|Añade una nota sobre el grupo|Ajouter une note sur ce groupe|Notiz zur Gruppe|Заметка к этой группе|Adicione uma nota sobre o grupo
frameColor|注释框颜色|Frame color|枠の色|Color del marco|Couleur du cadre|Rahmenfarbe|Цвет рамки|Cor do quadro
frameHint|拖标题可移动框内完整包含的节点。按住 Alt 拖动只移框，拖右下角调整大小。|Drag the title to move all fully enclosed nodes. Alt-drag to move only the frame. Drag the bottom right to resize.|タイトルで枠内のノードを移動。Alt で枠のみ移動。右下でサイズ変更。|Arrastra el título para mover los nodos dentro. Alt mueve solo el marco. Ajusta el tamaño desde la esquina inferior derecha.|Faites glisser le titre pour déplacer les nœuds inclus. Alt déplace le cadre seul. Redimensionnez par le coin inférieur droit.|Titel zieht alle enthaltenen Knoten mit. Alt verschiebt nur den Rahmen. Größe unten rechts ändern.|Тяните заголовок для переноса всех вложенных узлов, с Alt только рамки. Размер меняется за правый нижний угол.|Arraste o título para mover os nós contidos. Alt move só o quadro. Redimensione pelo canto inferior direito.
resizeFrame|调整注释框大小|Resize frame|枠のサイズ変更|Redimensionar marco|Redimensionner le cadre|Rahmengröße ändern|Размер рамки|Redimensionar quadro
moveFrame|只移动框|Move frame only|枠のみ移動|Mover solo el marco|Déplacer le cadre seul|Nur Rahmen verschieben|Переместить только рамку|Mover só o quadro
removeFrame|移除注释框，保留节点|Remove frame, keep nodes|ノードを残し枠を削除|Quitar marco y dejar nodos|Retirer le cadre, garder les nœuds|Rahmen entfernen, Knoten behalten|Удалить рамку, сохранив узлы|Remover quadro, manter nós
runFrame|运行框内节点|Run frame|枠内を実行|Ejecutar marco|Exécuter le cadre|Rahmen ausführen|Запустить группу|Executar quadro
exportSelection|导出选中部分|Export selection|選択範囲を書き出す|Exportar selección|Exporter la sélection|Auswahl exportieren|Экспорт выделенного|Exportar seleção
appendBoard|追加工作流|Append workflow|ワークフローを追加|Añadir flujo|Ajouter un flux|Workflow anfügen|Добавить процесс|Anexar fluxo
editText|打开正文|Open text|テキストを開く|Abrir texto|Ouvrir le texte|Text öffnen|Открыть текст|Abrir texto
textResult|文字结果|Text result|テキスト出力|Resultado de texto|Texte obtenu|Textausgabe|Текстовый результат|Resultado de texto
copyText|复制文字|Copy text|テキストをコピー|Copiar texto|Copier le texte|Text kopieren|Копировать текст|Copiar texto
copied|已复制|Copied|コピーしました|Copiado|Copié|Kopiert|Скопировано|Copiado
expandRows|按行展开|Expand rows|行ごとに展開|Expandir filas|Développer les lignes|Zeilen aufteilen|Развернуть строки|Expandir linhas
batchHint|每行会复制一组下游节点，放到画布右侧。保留原流程，不会自动运行。|Each row adds a copy of the downstream nodes to the right. The original stays intact. Nothing runs automatically.|各行の後続ノードを右側に複製します。元は残り、自動実行しません。|Cada fila copia los nodos siguientes a la derecha. Se conserva el original y no se ejecuta nada.|Chaque ligne copie les nœuds suivants à droite. L’original est conservé. Aucune exécution automatique.|Jede Zeile kopiert die Folgeknoten nach rechts. Das Original bleibt. Kein automatischer Start.|Каждая строка создаст копию следующих узлов справа. Исходная схема сохранится. Запуска не будет.|Cada linha copia os nós seguintes à direita. O original permanece. Nada será executado.
batchLimit|请提供 2 到 32 行非空内容|Supply 2 to 32 non-empty rows|空でない行を 2〜32 件用意してください|Usa de 2 a 32 filas no vacías|Fournissez 2 à 32 lignes non vides|2 bis 32 ausgefüllte Zeilen nötig|Нужно от 2 до 32 непустых строк|Use de 2 a 32 linhas não vazias
defaultAI|DSH 默认对话模型|DSH default chat model|DSH の既定チャットモデル|Modelo de chat de DSH|Modèle de discussion DSH|DSH-Standardchatmodell|Чат-модель DSH|Modelo de chat do DSH
localOnlyTask|本地处理|Processed locally|ローカル処理|Proceso local|Traitement local|Lokal verarbeitet|Локально|Processo local
listExample|输入多行文字，每行一个版本|Enter one variation per line|1 行に 1 パターン|Escribe una variante por línea|Une variante par ligne|Eine Variante je Zeile|По одному варианту на строку|Uma variação por linha
tableExample|粘贴表格，或把 CSV 文件拖入画布|Paste cells or drop a CSV onto the canvas|表を貼り付けるか CSV をキャンバスにドロップ|Pega celdas o arrastra un CSV al lienzo|Collez le tableau ou déposez un CSV sur le canevas|Zellen einfügen oder CSV auf die Leinwand ziehen|Вставьте таблицу или перетащите CSV на холст|Cole células ou arraste um CSV para a tela
jsonExample|例如 {"shots":[{"title":"日出"}]}|Example {"shots":[{"title":"Sunrise"}]}|例 {"shots":[{"title":"日の出"}]}|Ejemplo {"shots":[{"title":"Amanecer"}]}|Exemple {"shots":[{"title":"Aube"}]}|Beispiel {"shots":[{"title":"Morgen"}]}|Пример {"shots":[{"title":"Восход"}]}|Exemplo {"shots":[{"title":"Amanhecer"}]}
instructionExample|例如，把上文改写为三句旁白|For example, rewrite as three lines of narration|例文を 3 行のナレーションに書き換えて|Reescribe como tres líneas de narración|Reformule en trois phrases de narration|In drei Sätze Erzähltext umschreiben|Перепишите в три строки дикторского текста|Transforme em três falas de narração
zeroDivisor|除数不能为 0|Cannot divide by zero|0 で割れません|No se puede dividir por cero|Division par zéro impossible|Division durch null nicht möglich|Нельзя делить на ноль|Não é possível dividir por zero
badJsonPath|请检查 JSON 和字段路径|Check the JSON and field path|JSON とパスを確認してください|Revisa el JSON y la ruta|Vérifiez le JSON et le chemin|JSON und Feldpfad prüfen|Проверьте JSON и путь|Verifique o JSON e o caminho
badTable|需要列名和至少一行数据，请检查列号|Check the header, data rows and column|列名、データ行、列番号を確認|Revisa encabezado, datos y columna|Vérifiez en-têtes, lignes et colonne|Kopfzeile, Daten und Spalte prüfen|Проверьте заголовки, данные и столбец|Verifique cabeçalho, dados e coluna
rowMissing|请输入列表并选择有效行|Add items and choose an existing row|項目を追加し、有効な行を選択|Añade datos y elige una fila válida|Ajoutez des données et choisissez une ligne valide|Einträge hinzufügen und gültige Zeile wählen|Добавьте данные и выберите строку|Adicione itens e escolha uma linha válida
twoImages|请连接至少两张本地图片|Connect at least two local images|ローカル画像を 2 枚以上接続|Conecta al menos dos imágenes locales|Reliez au moins deux images locales|Mindestens zwei lokale Bilder verbinden|Подключите два локальных изображения|Conecte ao menos duas imagens locais
localOnly|请连接导入的素材或上游生成结果|Connect an imported file or a generated result|取り込んだ素材か生成結果を接続|Conecta un archivo importado o un resultado|Reliez un fichier importé ou un résultat|Importierte Datei oder Ergebnis verbinden|Подключите файл или результат генерации|Conecte um arquivo importado ou resultado
mediaFailed|无法处理该素材，请检查文件和格式|Cannot process this file. Check its format.|ファイルと形式を確認してください|Comprueba el archivo y su formato|Vérifiez le fichier et son format|Datei und Format prüfen|Проверьте файл и его формат|Verifique o arquivo e o formato
badTime|时间超出范围或结束早于起点|Check the time range against the clip duration|時間範囲を確認してください|Revisa los tiempos del clip|Vérifiez les temps de l’extrait|Zeitbereich des Clips prüfen|Проверьте временной диапазон|Verifique os tempos do clipe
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
chatHint|向助手描述需要搭建的工作流|Describe the desired workflow|作成したいワークフローを伝えてください|Describe el flujo que quieres crear|Décrivez le flux à créer|Beschreibe den gewünschten Workflow|Опишите нужный рабочий процесс|Descreva o fluxo que deseja criar
proposal|工作流草案|Workflow draft|ワークフローの下書き|Borrador de flujo|Brouillon de flux|Workflow-Entwurf|Черновик процесса|Rascunho de fluxo
addDraft|添加到画布|Add to canvas|キャンバスに追加|Añadir al lienzo|Ajouter au canevas|Zur Leinwand hinzufügen|Добавить на холст|Adicionar à tela
dismissDraft|忽略草案|Dismiss draft|下書きを破棄|Descartar borrador|Ignorer le brouillon|Entwurf verwerfen|Отклонить черновик|Descartar rascunho
draftStale|模型或引用的节点已更改，请让助手重新搭建|Models or referenced nodes changed. Ask the assistant for a new draft.|モデルまたは参照ノードが変更されました。下書きを再作成してください|Cambiaron los modelos o nodos. Pide otro borrador.|Les modèles ou nœuds ont changé. Demandez un autre brouillon.|Modelle oder Knoten geändert. Neuen Entwurf anfordern.|Модели или узлы изменились. Запросите новый черновик.|Modelos ou nós alterados. Solicite outro rascunho.
draftAdded|工作流已添加，可撤销|Workflow added. Undo is available.|追加しました。元に戻せます|Flujo añadido. Puedes deshacerlo.|Flux ajouté. Action réversible.|Workflow hinzugefügt. Rückgängig möglich.|Процесс добавлен. Можно отменить.|Fluxo adicionado. É possível desfazer.
searchFields|搜索参数名称或说明|Search parameter names or descriptions|パラメータ名や説明を検索|Buscar parámetros o descripciones|Chercher un paramètre ou une description|Parameter oder Beschreibung suchen|Поиск по параметрам и описаниям|Buscar parâmetros ou descrições
on|开启|On|オン|Activado|Activé|Ein|Вкл.|Ativado
off|关闭|Off|オフ|Desactivado|Désactivé|Aus|Выкл.|Desativado
aspect|宽高比|Aspect ratio|縦横比|Relación de aspecto|Format d’image|Seitenverhältnis|Соотношение сторон|Proporção
tier|分辨率档位|Resolution|解像度|Resolución|Résolution|Auflösung|Разрешение|Resolução
text|文本|Text|テキスト|Texto|Texte|Text|Текст|Texto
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
sources|输入素材|Sources|入力素材|Fuentes|Sources|Quellen|Источники|Fontes
nodes|生成节点|Generators|生成ノード|Generadores|Générateurs|Generatoren|Генераторы|Geradores
add|添加节点|Add node|ノードを追加|Añadir nodo|Ajouter un nœud|Knoten hinzufügen|Добавить узел|Adicionar nó
welcome|从一个节点开始|Start with a node|ノードから始めましょう|Empieza con un nodo|Commencez par un nœud|Mit einem Knoten beginnen|Начните с узла|Comece com um nó
welcomeHint|双击空白处添加节点，或拖入文字、表格和媒体文件|Double-click to add nodes, or drop text files, tables and media|ダブルクリックでノードを追加、または文書・表・メディアをドロップ|Haz doble clic para añadir nodos o arrastra texto, tablas o multimedia|Double-cliquez pour ajouter des nœuds ou déposez du texte, des tableaux ou des médias|Doppelklicken für Knoten oder Text, Tabellen und Medien ablegen|Дважды нажмите для добавления узлов или перетащите документы, таблицы и медиа|Clique duas vezes para adicionar nós ou solte documentos, tabelas e mídia
examples|模板库|Template library|テンプレートライブラリ|Biblioteca de plantillas|Bibliothèque de modèles|Vorlagenbibliothek|Библиотека шаблонов|Biblioteca de modelos
recipeHint|点击模板添加到画布。画布已有内容时，带 Start 连线的模板会在独立子工作流中打开。|Click a template to add it. On a populated canvas, templates wired to Start open in a new subworkflow.|クリックして追加します。作業中のキャンバスでは Start に接続されたテンプレートが新しいサブフローで開きます。|Haz clic para añadir. En un lienzo con contenido, las plantillas con Start se abren en un subflujo.|Cliquer pour ajouter. Sur un canevas occupé, les modèles reliés à Start s’ouvrent dans un sous-flux.|Zum Einfügen anklicken. Auf belegten Arbeitsflächen öffnen Vorlagen mit Start-Verbindung einen Teilablauf.|Нажмите для добавления. На непустом холсте шаблоны со связью Start открываются в новом подпроцессе.|Clique para adicionar. Em uma tela com conteúdo, modelos ligados a Start abrem em um subfluxo.
findTemplate|搜索模板|Search templates|テンプレートを検索|Buscar plantillas|Rechercher un modèle|Vorlagen suchen|Поиск шаблонов|Buscar modelos
saveSelection|选区存为模板|Save selection as template|選択範囲をテンプレートに保存|Guardar selección como plantilla|Créer à partir de la sélection|Auswahl als Vorlage speichern|Сохранить выделение как шаблон|Salvar seleção como modelo
saveTemplate|保存模板|Save template|テンプレートを保存|Guardar plantilla|Enregistrer le modèle|Vorlage speichern|Сохранить шаблон|Salvar modelo
editTemplate|编辑模板|Edit template|テンプレートを編集|Editar plantilla|Modifier le modèle|Vorlage bearbeiten|Изменить шаблон|Editar modelo
templateTitle|模板名称|Template name|テンプレート名|Nombre de la plantilla|Nom du modèle|Vorlagenname|Название шаблона|Nome do modelo
templateNote|说明（选填）|Description (optional)|説明（任意）|Descripción (opcional)|Description (facultatif)|Beschreibung (optional)|Описание (необязательно)|Descrição (opcional)
templateSize|{n} 个节点|{n} nodes|ノード {n} 個|{n} nodos|{n} nœuds|{n} Knoten|Узлов {n}|{n} nós
templatePrivacy|提示词、链接和输入素材将保存在本地模板库，可在其他对话中使用。运行结果不保存。|Prompts, URLs and input files are saved locally for use in other conversations. Run results are omitted.|プロンプト、リンク、入力素材をローカルに保存し、他の会話で利用できます。実行結果は保存しません。|Las instrucciones, enlaces y archivos de entrada se guardan localmente para otras conversaciones. Se omiten los resultados.|Les consignes, liens et fichiers d’entrée sont conservés en local pour les autres conversations. Les résultats sont exclus.|Prompts, Links und Eingaben werden lokal für andere Chats gespeichert. Ergebnisse werden ausgelassen.|Промпты, ссылки и файлы сохранятся локально для других чатов. Результаты не сохраняются.|Comandos, links e arquivos de entrada ficam salvos localmente para outras conversas. Os resultados são omitidos.
templateSaved|模板已保存|Template saved|保存しました|Plantilla guardada|Modèle enregistré|Vorlage gespeichert|Шаблон сохранён|Modelo salvo
templateInFlow|已在新子工作流中打开模板|Opened in a new subworkflow|新しいサブフローで開きました|Plantilla abierta en un subflujo|Modèle ouvert dans un sous-flux|Im neuen Teilablauf geöffnet|Шаблон открыт в новом подпроцессе|Modelo aberto em um novo subfluxo
templateExists|存在同名模板，是否覆盖？|A template with this name exists. Overwrite it?|同名のテンプレートがあります。上書きしますか？|Ya existe una plantilla con ese nombre. ¿Sobrescribirla?|Un modèle porte déjà ce nom. Le remplacer ?|Eine Vorlage mit diesem Namen ist vorhanden. Überschreiben?|Шаблон с таким названием уже есть. Заменить?|Já existe um modelo com esse nome. Substituir?
overwriteTemplate|覆盖|Overwrite|上書き|Sobrescribir|Remplacer|Überschreiben|Заменить|Substituir
deleteTemplateConfirm|从模板库删除这个模板？已放到画布上的节点会保留。|Delete this template from the library? Nodes on the canvas will stay.|このテンプレートを削除しますか？キャンバス上のノードは残ります。|¿Eliminar la plantilla? Los nodos del lienzo se conservarán.|Supprimer ce modèle ? Les nœuds du canevas seront conservés.|Vorlage löschen? Knoten auf der Arbeitsfläche bleiben erhalten.|Удалить шаблон? Узлы на холсте сохранятся.|Excluir o modelo? Os nós na tela serão mantidos.
discardTemplate|放弃修改|Discard changes|変更を破棄|Descartar cambios|Abandonner|Änderungen verwerfen|Отменить правки|Descartar alterações
discardTemplateHint|退出编辑并放弃未保存的模板修改？|Close the template and discard unsaved changes?|保存せずにテンプレートを閉じますか？|¿Salir sin guardar los cambios de la plantilla?|Quitter sans enregistrer les modifications du modèle ?|Vorlage ohne Speichern schließen?|Закрыть шаблон без сохранения изменений?|Sair sem salvar as alterações no modelo?
templatesChanged|模板库已在其他窗口更新。请核对后重试，或换个名称保存。|The library changed in another window. Review it and retry or save under another name.|別の画面で更新されました。確認して再試行するか、別名で保存してください。|La biblioteca cambió en otra ventana. Revisa y reintenta o usa otro nombre.|La bibliothèque a changé. Vérifier puis réessayer ou enregistrer sous un autre nom.|Bibliothek in anderem Fenster geändert. Prüfen und erneut versuchen oder anderen Namen wählen.|Библиотека изменилась. Проверьте и повторите или сохраните под другим именем.|A biblioteca mudou em outra janela. Confira e tente de novo ou use outro nome.
noTemplates|选中画布上的节点，右键选择「选区存为模板」。|Select nodes and choose Save selection as template from the context menu.|ノードを選択し、右クリックでテンプレートに保存できます。|Selecciona nodos y guarda la selección como plantilla desde el menú contextual.|Sélectionner des nœuds puis enregistrer la sélection dans le menu contextuel.|Knoten auswählen und per Rechtsklick als Vorlage speichern.|Выделите узлы и сохраните их как шаблон через контекстное меню.|Selecione nós e salve a seleção como modelo no menu de contexto.
${templateRows}
sceneText|场景文案|Scene text|場面の文章|Texto de escena|Texte de la scène|Szenentext|Текст сцены|Texto da cena
runningTotal|累计值|Running total|累計|Acumulado|Cumul|Zwischensumme|Сумма|Acumulado
finalTotal|最终结果|Final total|最終結果|Resultado final|Total final|Ergebnis|Итог|Total final
sampleMotion|镜头沿水面缓慢推进，水面泛起涟漪。|Track slowly across the water as ripples spread.|波紋が広がる水面をゆっくりと前進する。|Avanza lentamente sobre el agua mientras se forman ondas.|Avancer lentement sur l’eau tandis que des rides se forment.|Langsam über das Wasser fahren, während sich Wellen ausbreiten.|Камера медленно движется над водой, расходится рябь.|Avance devagar sobre a água enquanto as ondulações se espalham.
sampleRiver|江面|river|川|río|fleuve|Fluss|рекой|rio
sampleLake|湖面|lake|湖|lago|lac|See|озером|lago
sampleDay|清晨，江面上的薄雾慢慢散去。|Morning mist lifts from the river.|朝、川の霧が晴れていく。|Se disipa la niebla sobre el río.|La brume du matin se lève sur le fleuve.|Der Morgennebel über dem Fluss lichtet sich.|Утром туман над рекой рассеивается.|A neblina da manhã se dissipa sobre o rio.
sampleNight|傍晚，江面映出第一盏渔灯。|The first lantern glows on the river at dusk.|夕暮れ、川に最初の漁火が映る。|El primer farol se refleja en el río al atardecer.|Le premier fanal se reflète sur le fleuve.|Die erste Laterne spiegelt sich im Fluss.|Над рекой зажигается первый фонарь.|A primeira lanterna se reflete no rio ao anoitecer.
process|运行|Run|実行|Ejecutar|Exécuter|Starten|Выполнить|Executar
processing|处理中|Processing|処理中|Procesando|En cours|Verarbeitung|Обработка|Processando
processed|处理完成|Processing complete|処理完了|Proceso completado|Traitement terminé|Verarbeitung abgeschlossen|Обработка завершена|Processamento concluído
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
linked|已接入上游文字，断开后恢复草稿|Linked text replaces the draft until disconnected.|接続中は入力元を使用。切断すると下書きに戻ります|Desconectar para recuperar el borrador.|Déconnecter pour retrouver le brouillon.|Nach dem Trennen wird der Entwurf wiederhergestellt.|После отключения вернётся черновик.|Desconecte para restaurar o rascunho.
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
controlFlow|流程控制|Flow control|フロー制御|Control de flujo|Contrôle du flux|Ablaufsteuerung|Управление потоком|Controle de fluxo
execBranch|条件分支|Branch|条件分岐|Bifurcación|Branchement|Verzweigung|Условие|Condição
sequence|并行序列|Parallel sequence|並列シーケンス|Secuencia paralela|Séquence parallèle|Parallele Sequenz|Параллельные ветви|Sequência paralela
forLoop|For 循环|For loop|For ループ|Bucle For|Boucle For|For-Schleife|Цикл For|Laço For
firstIndex|起始值|First|開始値|Inicio|Début|Startwert|Начало|Início
lastIndex|结束值|Last|終了値|Fin|Fin|Endwert|Конец|Fim
loopStep|步长|Step|増分|Paso|Pas|Schritt|Шаг|Passo
loopIndex|索引|Index|インデックス|Índice|Indice|Index|Индекс|Índice
loopBody|循环体|Loop body|ループ本体|Cuerpo|Corps|Schleife|Тело цикла|Corpo
arm|分支|Branch|分岐|Rama|Branche|Zweig|Ветвь|Ramo
armCount|分支数|Branches|分岐数|Ramas|Branches|Zweige|Ветви|Ramos
addArm|添加并行分支|Add parallel branch|並列分岐を追加|Añadir rama paralela|Ajouter une branche parallèle|Parallelen Zweig hinzufügen|Добавить параллельную ветвь|Adicionar ramo paralelo
removeArm|移除末尾分支|Remove last branch|最後の分岐を削除|Quitar última rama|Supprimer la dernière branche|Letzten Zweig entfernen|Убрать последнюю ветвь|Remover último ramo
onCompleted|完成|Completed|完了|Al terminar|Terminé|Abgeschlossen|Готово|Concluído
execBranchHint|根据条件只运行真或假其中一路，执行完再从「完成」继续。|Run only the True or False path, then continue from Completed.|真か偽の一方を実行し、完了へ進みます。|Ejecuta solo Verdadero o Falso y continúa al terminar.|Exécuter Vrai ou Faux, puis passer à Terminé.|Nur Wahr oder Falsch ausführen, dann fortfahren.|Выполняется одна ветвь, затем выход «Готово».|Executa apenas Verdadeiro ou Falso e continua ao concluir.
sequenceHint|各分支同时启动，执行线汇合后继续。只在用到生成结果时等待。|Branches start together and rejoin at Completed. Wait for generated results only when used.|各分岐を同時に開始し、完了で合流します。生成結果は使う時にだけ待ちます。|Las ramas empiezan juntas y se reúnen al terminar. Los resultados se esperan cuando se usan.|Les branches démarrent ensemble puis se rejoignent. Les générations sont attendues à leur utilisation.|Zweige starten zusammen und laufen wieder zusammen. Auf erzeugte Ergebnisse wird erst bei Bedarf gewartet.|Ветви стартуют вместе и сходятся в конце. Ожидание генерации только при использовании результата.|Os ramos começam juntos e voltam a se unir. A geração só aguarda quando o resultado é usado.
forLoopHint|包含结束值。每轮执行完循环体再更新索引，负步长可倒序。|Includes the last index. Finish each pass before the next. Use a negative step to count down.|終了値を含み、各回の終了後に進みます。負の増分で降順になります。|Incluye el final. Espera cada vuelta y admite pasos negativos.|Fin incluse. Chaque tour attend le précédent. Pas négatif pour décompter.|Endwert inklusive. Jeder Durchlauf wartet auf den vorherigen. Negativer Schritt zählt abwärts.|Конец включён. Шаг выполняется после завершения тела. Отрицательный шаг для обратного счёта.|Inclui o fim. Cada volta aguarda a anterior. Passo negativo para ordem inversa.
parallelWrite|多个并行分支写入同一个变量。请分开保存，或在「完成」后赋值。|Parallel branches write the same variable. Use separate variables or assign after Completed.|並列分岐が同じ変数に書き込みます。変数を分けるか、完了後に代入してください。|Varias ramas escriben la misma variable. Usa variables distintas o asigna al terminar.|Des branches écrivent la même variable. Séparer les variables ou affecter après la fin.|Mehrere Zweige schreiben dieselbe Variable. Getrennte Variablen nutzen oder danach zuweisen.|Параллельные ветви меняют одну переменную. Разделите их или присвойте значение после завершения.|Vários ramos gravam na mesma variável. Use variáveis diferentes ou atribua ao concluir.
parallelDependency|并行分支共用同一项任务。请把这项任务接到并行序列之前。|Run the shared task before the parallel sequence.|共有タスクを並列処理の前に実行してください。|Ejecuta la tarea compartida antes de la secuencia paralela.|Exécuter la tâche partagée avant la séquence parallèle.|Gemeinsame Aufgabe vor der parallelen Sequenz ausführen.|Выполните общую задачу до параллельных ветвей.|Execute a tarefa compartilhada antes da sequência paralela.
parallelLimit|并行任务超过 12 个，请分组运行。|More than 12 concurrent tasks. Split into groups.|同時実行は 12 件までです。グループに分けてください。|Máximo de 12 tareas simultáneas. Divide el trabajo.|Maximum de 12 tâches simultanées. Former des groupes.|Maximal 12 gleichzeitige Aufgaben. In Gruppen aufteilen.|Не более 12 одновременных задач. Разбейте на группы.|Máximo de 12 tarefas simultâneas. Divida em grupos.
loopStepInvalid|起始值、结束值和步长须为整数，步长不能为 0。|Use whole numbers and a nonzero step.|整数を指定し、増分は 0 以外にしてください。|Usa enteros y un paso distinto de cero.|Utiliser des entiers et un pas non nul.|Ganze Zahlen und Schritt ungleich null verwenden.|Нужны целые числа и ненулевой шаг.|Use números inteiros e passo diferente de zero.
iterationLimit|单个循环最多执行 100 轮，请缩小范围或增大步长。|Limit each loop to 100 passes. Reduce the range or increase the step.|ループは 100 回までです。範囲を狭めるか増分を大きくしてください。|Máximo de 100 vueltas. Reduce el rango o aumenta el paso.|Maximum de 100 tours. Réduire la plage ou augmenter le pas.|Maximal 100 Durchläufe. Bereich verkleinern oder Schritt vergrößern.|До 100 итераций. Уменьшите диапазон или увеличьте шаг.|Até 100 voltas. Reduza o intervalo ou aumente o passo.
executionLimit|执行步骤超过 2000 个，请减少循环轮数。|Over 2,000 steps. Reduce the loop counts.|2,000 ステップを超えました。ループ回数を減らしてください。|Más de 2000 pasos. Reduce las iteraciones.|Plus de 2 000 étapes. Réduire le nombre de tours.|Über 2000 Schritte. Weniger Durchläufe verwenden.|Больше 2000 шагов. Уменьшите число итераций.|Mais de 2000 etapas. Reduza as repetições.
loopPending|运行前需要确定循环次数，请为范围和步长提供已知数值。|The loop count must be known before running. Supply a known range and step.|実行前に回数を確定できる範囲と増分を指定してください。|Indica el rango y el paso antes de ejecutar.|Fournir la plage et le pas avant de lancer la boucle.|Bereich und Schritt vor dem Start festlegen.|До запуска укажите известные границы и шаг цикла.|Informe intervalo e passo conhecidos antes de executar.
loopIndexUnavailable|索引仅在循环体内可用。要在完成后使用，请先存入变量。|The index is available inside the loop body. Save it to a variable to use it afterward.|インデックスはループ内のみ有効です。後で使うには変数に保存してください。|El índice solo está disponible en el bucle. Guárdalo en una variable para usarlo después.|Indice disponible dans la boucle. Le stocker dans une variable pour le réutiliser ensuite.|Index nur im Schleifenkörper verfügbar. Für später in einer Variable speichern.|Индекс доступен в теле цикла. Сохраните его в переменной для дальнейшего использования.|O índice só existe no corpo do laço. Salve-o em uma variável para uso posterior.
runMaximum|条件取决于运行结果。以下为可能产生费用的请求上限，实际只运行命中的分支。|A condition depends on a result. This is the maximum billable request count. Only the matching path will run.|結果に応じて分岐します。表示は課金対象の最大件数です。選ばれた経路のみ実行します。|La condición depende del resultado. Se muestra el máximo de solicitudes de pago. Solo se ejecuta la rama elegida.|La condition dépend du résultat. Le maximum de requêtes payantes est affiché. Seule la branche choisie sera exécutée.|Die Bedingung hängt vom Ergebnis ab. Angegeben ist die Höchstzahl kostenpflichtiger Anfragen. Nur der gewählte Zweig läuft.|Условие зависит от результата. Указан максимум платных запросов. Запустится только выбранная ветвь.|A condição depende do resultado. Este é o limite de solicitações pagas. Só o ramo escolhido será executado.
runCount|将提交以下生成任务，可能产生费用。|These requests may incur charges.|次の生成を実行します。料金がかかる場合があります。|Las siguientes tareas pueden generar cargos.|Ces requêtes peuvent être facturées.|Diese Aufträge können Kosten verursachen.|За следующие запросы может взиматься плата.|As solicitações a seguir podem ter custos.
running|生成中|Generating|生成中|Generando|Génération|Läuft|Создание|Gerando
waitingInput|等待输入|Waiting for input|入力待ち|Espera datos|Attend l’entrée|Warte auf Eingabe|Ждёт данные|Aguarda entrada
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
importHint|替换当前画布？可以撤销。素材文件仅在原会话可用。|Replace the canvas? This can be undone. Files stay in the original session.|置き換えますか？元に戻せます。素材は元のセッションのみで使えます。|¿Reemplazar? Se puede deshacer. Los archivos quedan en la sesión original.|Remplacer le canevas ? Action réversible. Les fichiers restent dans la session initiale.|Ersetzen? Rückgängig möglich. Dateien bleiben in der ursprünglichen Sitzung.|Заменить холст? Действие обратимо. Файлы остаются в исходном сеансе.|Substituir? É possível desfazer. Os arquivos ficam na sessão original.
exportHint|工作流包含提示词和链接，不含媒体文件|Includes prompts and URLs. Media files stay in this session.|プロンプトと URL のみ。素材はセッションに残ります。|Incluye prompts y enlaces. No incluye archivos.|Inclut les prompts et liens, sans fichiers.|Mit Prompts und Links, ohne Mediendateien.|С запросами и ссылками, без файлов.|Inclui prompts e links, sem arquivos.
shortcuts|快捷键与操作|Keyboard & mouse|ショートカットと操作|Teclado y ratón|Clavier et souris|Tastatur und Maus|Клавиши и мышь|Teclado e mouse
zoom|以光标为中心缩放|Zoom at cursor|カーソル位置で拡大縮小|Zoom en el cursor|Zoom sur le pointeur|Am Zeiger zoomen|Масштаб у курсора|Zoom no cursor
wheel|滚轮|Wheel|ホイール|Rueda|Molette|Mausrad|Колесо|Roda
drag|拖动|Drag|ドラッグ|Arrastrar|Glisser|Ziehen|Тянуть|Arrastar
marquee|框选节点|Box select|範囲選択|Seleccionar área|Sélection par zone|Rahmenauswahl|Рамка выделения|Selecionar área
multi|多选|Multi-select|複数選択|Selección múltiple|Sélection multiple|Mehrfachauswahl|Множественный выбор|Seleção múltipla
click|单击|Click|クリック|Clic|Clic|Klick|Щелчок|Clique
linkHint|连接高亮端口，或拖到空白处添加节点|Connect a highlighted port or drop on empty space to add a node|強調された端子につなぐか、空白にドロップして追加|Conecta un puerto resaltado o suelta en un espacio vacío para añadir|Relier un port en surbrillance ou déposer dans le vide pour ajouter|Hervorgehobenen Anschluss verbinden oder im freien Bereich ablegen|Соедините с выделенным портом или отпустите на свободном месте|Conecte a uma porta destacada ou solte no espaço vazio para adicionar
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
conflict|其他窗口已保存新版本。请先导出本地工作流再重新加载。|Another window saved changes. Export a copy before reloading.|別の画面で保存済みです。書き出してから再読み込みしてください。|Otra ventana guardó cambios. Exporta antes de recargar.|Modifié ailleurs. Exportez avant de recharger.|Anderes Fenster hat gespeichert. Vor dem Neuladen exportieren.|Изменено в другом окне. Экспортируйте перед обновлением.|Outra janela salvou. Exporte antes de recarregar.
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
recovered|已找回生成结果，后续节点可手动运行|Result restored. Run downstream nodes when ready.|結果を復元しました。後続ノードは手動で実行できます|Resultado recuperado. Ejecuta los siguientes nodos cuando quieras.|Résultat récupéré. Les nœuds suivants peuvent être lancés.|Ergebnis wiederhergestellt. Folgeknoten bei Bedarf starten.|Результат восстановлен. Следующие узлы можно запустить вручную.|Resultado recuperado. Execute os próximos nós quando quiser.
jobChanged|画布已更改，未覆盖当前结果。请先核对服务商记录|The canvas changed. Current results kept. Check the provider before retrying.|キャンバス変更のため上書きしません。再実行前に提供元を確認してください|El lienzo cambió. Resultados conservados. Comprueba el proveedor antes de repetir.|Canevas modifié. Résultats conservés. Vérifiez auprès du fournisseur avant de relancer.|Leinwand geändert. Ergebnisse behalten. Vor erneutem Start Anbieter prüfen.|Холст изменён. Результаты сохранены. Перед повтором проверьте статус у провайдера.|Tela alterada. Resultados mantidos. Confira o provedor antes de repetir.
connect|连接|Connect|接続|Conectar|Relier|Verbinden|Соединить|Conectar
clear|清空画布|Clear canvas|すべて消去|Vaciar lienzo|Effacer le canevas|Leinwand leeren|Очистить холст|Limpar tela
clearHint|移除所有节点和连线？可通过撤销恢复。|Remove all nodes and links? This can be undone.|すべてのノードと接続を削除しますか？元に戻せます。|¿Quitar todos los nodos y enlaces? Se puede deshacer.|Supprimer tous les nœuds et liens ? Action réversible.|Alle Knoten und Verbindungen entfernen? Rückgängig möglich.|Удалить все узлы и связи? Можно отменить.|Remover todos os nós e conexões? É possível desfazer.`;
export const messages = Object.fromEntries(languages.map(lang => [lang, {}]));
for (const row of rows.split('\n')) {
  const [key, ...translations] = row.split('|');
  if (translations.length !== languages.length || translations.some(value => !value.trim()) || Object.hasOwn(messages.en, key)) {
    throw new Error('Invalid translation: ' + key);
  }
  languages.forEach((lang, i) => { messages[lang][key] = translations[i]; });
}
