import { KEYS, MAP_TILES, MUSIC, SOUNDS } from '@pyquest/runtime';
import { Blockly, type Block } from './blockly';

/** Block colours by family, so a child links a colour with a kind of command. */
const DRAW = 210;
const VALUE = 160;
const VARIABLE = 330;
const RAW = 60;
const LIBRARY = 20;
const BLANK = '#c8ccd4';
const COMMENT = '#8fb996';
const LOOP = 30;
const CONDITION = 260;
const FUNCTION = 290;
const EVENT = 45;
const LIST = 200;
const DICT = 110;
const SOUND = 345;

/** Dropdown labels: what the child hears, then the name the code uses (ADR 0007). */
/** The tile dropdown of the map blocks: a picture word for each draw_map letter (ADR 0017). */
const TILE_LABEL: Record<(typeof MAP_TILES)[number], string> = {
  C: '🌱 cỏ',
  D: '🟫 đường',
  N: '💧 nước',
  G: '🪵 sàn gỗ',
  R: '🚧 hàng rào',
  T: '🌲 thông',
  X: '🌳 sồi',
  H: '🌸 hoa',
  B: '🌿 bụi',
  S: '🪨 đá',
  L: '🪷 sen',
  P: '🎋 lau sậy',
  U: '🪵 gốc cây',
  F: '🌴 dương xỉ',
  K: '🛢️ thùng',
  Y: '🌾 cỏ cao',
  O: '🗿 tảng đá',
};
const MAP = 160;
const tileField = {
  type: 'field_dropdown',
  name: 'TILE',
  options: MAP_TILES.map((t) => [`${TILE_LABEL[t]} (${t})`, t]),
};

const SOUND_LABEL: Record<(typeof SOUNDS)[number], string> = {
  flap: 'vỗ cánh',
  point: 'ghi điểm',
  hit: 'va chạm',
  fall: 'rơi',
  win: 'thắng',
  click: 'tách',
};
const MUSIC_LABEL: Record<(typeof MUSIC)[number], string> = {
  happy: 'vui',
  adventure: 'phiêu lưu',
  calm: 'êm',
};
const KEY_LABEL: Record<(typeof KEYS)[number], string> = {
  left: '← trái',
  right: '→ phải',
  up: '↑ lên',
  down: '↓ xuống',
  space: 'Space / chạm',
  '1': 'số 1',
  '2': 'số 2',
  '3': 'số 3',
};

/** Labels are Vietnamese; the code they make is English Python (spec §5). */
const JSON_DEFS = [
  {
    type: 'pq_import',
    message0: '📦 dùng thư viện pyquest',
    previousStatement: null,
    nextStatement: null,
    colour: LIBRARY,
    tooltip:
      'from pyquest import *: mở hộp mảnh gốc (draw_rect, draw_image, key_pressed…). Luôn đặt ở dòng đầu.',
  },
  {
    type: 'pq_print',
    message0: 'nói %1',
    args0: [{ type: 'input_value', name: 'VALUE' }],
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'print(...): hiện bong bóng thoại trên sân chơi.',
  },
  {
    type: 'pq_clear',
    message0: 'tô nền màu %1',
    args0: [{ type: 'input_value', name: 'COLOR' }],
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'clear(màu): tô kín sân chơi bằng một màu.',
  },
  {
    type: 'pq_draw_rect',
    message0: 'vẽ hình chữ nhật x %1 y %2 rộng %3 cao %4 màu %5',
    args0: [
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'W' },
      { type: 'input_value', name: 'H' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_rect(x, y, rộng, cao, màu)',
  },
  {
    type: 'pq_assign',
    message0: 'đặt %1 = %2',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'x' },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: VARIABLE,
    tooltip: 'Cất một giá trị vào biến.',
  },
  {
    type: 'pq_var_get',
    message0: '%1',
    args0: [{ type: 'field_input', name: 'NAME', text: 'x' }],
    output: null,
    colour: VARIABLE,
    tooltip: 'Giá trị đang cất trong biến.',
  },
  {
    type: 'pq_number',
    message0: '%1',
    args0: [{ type: 'field_number', name: 'NUM', value: 0 }],
    output: 'Number',
    colour: VALUE,
  },
  {
    type: 'pq_text',
    message0: '" %1 "',
    args0: [{ type: 'field_input', name: 'TEXT', text: '' }],
    output: 'String',
    colour: VALUE,
  },
  {
    type: 'pq_arith',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['+', '+'],
          ['−', '-'],
          ['×', '*'],
          ['÷', '/'],
          ['% (dư)', '%'],
        ],
      },
      { type: 'input_value', name: 'B' },
    ],
    inputsInline: true,
    output: 'Number',
    colour: VALUE,
  },
  {
    type: 'pq_draw_image',
    message0: 'vẽ ảnh %1 tại x %2 y %3 lật ngược %4',
    args0: [
      { type: 'input_value', name: 'PATH' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'field_checkbox', name: 'FLIP', checked: false },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_image("images/bird.png", x, y): dán cả một file ảnh, góc trên bên trái ở (x, y).',
  },
  {
    type: 'pq_draw_image_scale',
    message0: 'vẽ ảnh %1 tại x %2 y %3 phóng to %4 lần',
    args0: [
      { type: 'input_value', name: 'PATH' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'SCALE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_image(ảnh, x, y, scale=3): dán ảnh to gấp 3, góc trên bên trái ở (x, y). Hợp với hình pixel nhỏ.',
  },
  {
    type: 'pq_draw_image_frame',
    message0: 'vẽ ảnh %1 tại x %2 y %3 hình số %4 phóng to %5 lần',
    args0: [
      { type: 'input_value', name: 'PATH' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'FRAME' },
      { type: 'input_value', name: 'SCALE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_image(ảnh, x, y, frame=4, scale=2): một ảnh có nhiều hình, vẽ hình số 4. Nhân vật đi: 0–1 xuống, 2–3 trái, 4–5 phải, 6–7 lên.',
  },
  {
    type: 'pq_draw_text',
    message0: 'viết chữ %1 tại x %2 y %3',
    args0: [
      { type: 'input_value', name: 'TEXT' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_text(chữ, x, y): viết chữ, (x, y) là tâm của chữ.',
  },
  {
    type: 'pq_draw_text_size',
    message0: 'viết chữ %1 tại x %2 y %3 cỡ %4',
    args0: [
      { type: 'input_value', name: 'TEXT' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'SIZE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_text(chữ, x, y, cỡ): viết chữ to nhỏ tùy ý; cỡ thường là 24.',
  },
  {
    type: 'pq_draw_circle',
    message0: 'vẽ hình tròn tâm x %1 y %2 bán kính %3 màu %4',
    args0: [
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'R' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_circle(x, y, bán kính, màu): tô một hình tròn, (x, y) là tâm.',
  },
  {
    type: 'pq_draw_ellipse',
    message0: 'vẽ hình elip tâm x %1 y %2 rộng %3 cao %4 màu %5',
    args0: [
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'W' },
      { type: 'input_value', name: 'H' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_ellipse(x, y, rộng, cao, màu): tô một hình elip, (x, y) là tâm. Hợp để vẽ mặt, thân, mây.',
  },
  {
    type: 'pq_draw_arc',
    message0: 'vẽ cung tròn tâm x %1 y %2 bán kính %3 từ góc %4 tới góc %5 màu %6',
    args0: [
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'R' },
      { type: 'input_value', name: 'START' },
      { type: 'input_value', name: 'END' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_arc(x, y, bán kính, góc đầu, góc cuối, màu): một phần đường tròn. 0 tới 180 là nụ cười.',
  },
  {
    type: 'pq_draw_map',
    message0: 'vẽ bản đồ %1',
    args0: [{ type: 'input_value', name: 'ROWS' }],
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip:
      'draw_map(ban_do): mỗi dòng chữ là một hàng ô 30 × 30. C cỏ, D đường, N nước, G gỗ, R rào, T thông, X sồi, H hoa, B bụi, S đá, L sen, P lau, U gốc cây, F dương xỉ, K thùng, Y cỏ cao, O tảng đá.',
  },
  {
    type: 'pq_map_tile',
    message0: 'ô của bản đồ %1 tại x %2 y %3',
    args0: [
      { type: 'input_value', name: 'ROWS' },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
    ],
    inputsInline: true,
    output: 'String',
    colour: DRAW,
    tooltip:
      'map_tile(ban_do, x, y): chữ của ô dưới điểm (x, y), ví dụ "N" là nước. Ngoài bản đồ là " ".',
  },
  {
    type: 'pq_fill_map',
    message0: 'tô cả bản đồ %1',
    args0: [tileField],
    previousStatement: null,
    nextStatement: null,
    colour: MAP,
    tooltip:
      'fill_map("C"): mọi ô của bản đồ thành một loại ô, ví dụ cỏ. Bản đồ có 20 cột, 20 hàng, đánh số từ 0.',
  },
  {
    type: 'pq_put_tile',
    message0: 'đặt %1 ở cột %2 hàng %3',
    args0: [tileField, { type: 'input_value', name: 'COL' }, { type: 'input_value', name: 'ROW' }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: MAP,
    tooltip:
      'put_tile("X", 5, 3): đặt một ô ở cột 5, hàng 3. Cột tính từ trái (0), hàng tính từ trên (0).',
  },
  {
    type: 'pq_fill_row',
    message0: 'tô hàng %1 hàng %2 từ cột %3 tới %4',
    args0: [
      tileField,
      { type: 'input_value', name: 'ROW' },
      { type: 'input_value', name: 'FROM' },
      { type: 'input_value', name: 'TO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: MAP,
    tooltip: 'fill_row("D", 8, 0, 19): tô một hàng ngang, từ cột 0 tới cột 19 (tính cả hai đầu).',
  },
  {
    type: 'pq_fill_column',
    message0: 'tô cột %1 cột %2 từ hàng %3 tới %4',
    args0: [
      tileField,
      { type: 'input_value', name: 'COL' },
      { type: 'input_value', name: 'FROM' },
      { type: 'input_value', name: 'TO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: MAP,
    tooltip: 'fill_column("D", 8, 0, 19): tô một cột dọc, từ hàng 0 tới hàng 19 (tính cả hai đầu).',
  },
  {
    type: 'pq_draw_built_map',
    message0: 'vẽ bản đồ',
    previousStatement: null,
    nextStatement: null,
    colour: MAP,
    tooltip: 'draw_map(): vẽ bản đồ em vừa dựng bằng các khối tô, đặt.',
  },
  {
    type: 'pq_map_tile_at',
    message0: 'ô bản đồ tại x %1 y %2',
    args0: [
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
    ],
    inputsInline: true,
    output: 'String',
    colour: MAP,
    tooltip: 'map_tile(x, y): chữ của ô dưới điểm (x, y), ví dụ "N" là nước. Ngoài bản đồ là " ".',
  },
  {
    type: 'pq_draw_line',
    message0: 'vẽ đường thẳng từ x %1 y %2 tới x %3 y %4 màu %5',
    args0: [
      { type: 'input_value', name: 'X1' },
      { type: 'input_value', name: 'Y1' },
      { type: 'input_value', name: 'X2' },
      { type: 'input_value', name: 'Y2' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_line(x1, y1, x2, y2, màu): kẻ một đường thẳng nối hai điểm.',
  },
  {
    type: 'pq_draw_line_width',
    message0: 'vẽ đường thẳng từ x %1 y %2 tới x %3 y %4 màu %5 dày %6',
    args0: [
      { type: 'input_value', name: 'X1' },
      { type: 'input_value', name: 'Y1' },
      { type: 'input_value', name: 'X2' },
      { type: 'input_value', name: 'Y2' },
      { type: 'input_value', name: 'COLOR' },
      { type: 'input_value', name: 'WIDTH' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_line(x1, y1, x2, y2, màu, độ dày): đường thẳng to nhỏ tùy ý; thường dày 3.',
  },
  {
    type: 'pq_draw_triangle',
    message0: 'vẽ tam giác góc 1 x %1 y %2 góc 2 x %3 y %4 góc 3 x %5 y %6 màu %7',
    args0: [
      { type: 'input_value', name: 'X1' },
      { type: 'input_value', name: 'Y1' },
      { type: 'input_value', name: 'X2' },
      { type: 'input_value', name: 'Y2' },
      { type: 'input_value', name: 'X3' },
      { type: 'input_value', name: 'Y3' },
      { type: 'input_value', name: 'COLOR' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DRAW,
    tooltip: 'draw_triangle(x1, y1, x2, y2, x3, y3, màu): tô một tam giác qua ba góc.',
  },
  {
    type: 'pq_str',
    message0: 'chữ của %1',
    args0: [{ type: 'input_value', name: 'A' }],
    output: 'String',
    colour: VALUE,
    tooltip: 'str(số): biến một số thành chữ, ví dụ str(12) là "12".',
  },
  {
    type: 'pq_abs',
    message0: 'giá trị tuyệt đối của %1',
    args0: [{ type: 'input_value', name: 'A' }],
    output: 'Number',
    colour: VALUE,
    tooltip:
      'abs(số): bỏ dấu trừ. abs(a - b) là khoảng cách giữa a và b, không cần biết số nào lớn hơn.',
  },
  {
    type: 'pq_aug',
    message0: '%1 %2 %3',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'x' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['+=', '+='],
          ['-=', '-='],
        ],
      },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: VARIABLE,
    tooltip: 'x += 2: cộng thêm 2 vào x. x -= 2: bớt đi 2.',
  },
  {
    type: 'pq_global',
    message0: 'dùng biến chung %1',
    args0: [{ type: 'field_input', name: 'NAMES', text: 'y' }],
    previousStatement: null,
    nextStatement: null,
    colour: VARIABLE,
    tooltip: 'global: trong một lệnh tự đặt, muốn đổi biến bên ngoài thì khai báo ở đây.',
  },
  {
    type: 'pq_for',
    message0: 'lặp %1 lần, đếm bằng %2 %3 %4',
    args0: [
      { type: 'input_value', name: 'COUNT' },
      { type: 'field_input', name: 'VAR', text: 'i' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LOOP,
    tooltip: 'for i in range(n): làm các lệnh bên trong n lần, i = 0, 1, 2…',
  },
  {
    type: 'pq_for_range',
    message0: 'lặp %1 từ %2 đến trước %3 %4 %5',
    args0: [
      { type: 'field_input', name: 'VAR', text: 'i' },
      { type: 'input_value', name: 'FROM' },
      { type: 'input_value', name: 'TO' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LOOP,
    tooltip: 'for i in range(a, b): i chạy từ a tới b - 1.',
  },
  {
    type: 'pq_if',
    message0: 'nếu %1 thì %2 %3',
    args0: [
      { type: 'input_value', name: 'COND' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: CONDITION,
  },
  {
    type: 'pq_if_else',
    message0: 'nếu %1 thì %2 %3 không thì %4',
    args0: [
      { type: 'input_value', name: 'COND' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
      { type: 'input_statement', name: 'ELSE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: CONDITION,
  },
  {
    type: 'pq_compare',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['==', '=='],
          ['!=', '!='],
          ['<', '<'],
          ['<=', '<='],
          ['>', '>'],
          ['>=', '>='],
        ],
      },
      { type: 'input_value', name: 'B' },
    ],
    inputsInline: true,
    output: 'Boolean',
    colour: CONDITION,
  },
  {
    type: 'pq_logic',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['và (and)', 'and'],
          ['hoặc (or)', 'or'],
        ],
      },
      { type: 'input_value', name: 'B' },
    ],
    inputsInline: true,
    output: 'Boolean',
    colour: CONDITION,
  },
  {
    type: 'pq_not',
    message0: 'không phải %1',
    args0: [{ type: 'input_value', name: 'A' }],
    output: 'Boolean',
    colour: CONDITION,
    tooltip: 'not: đổi đúng thành sai, sai thành đúng.',
  },
  {
    type: 'pq_bool',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BOOL',
        options: [
          ['True (đúng)', 'True'],
          ['False (sai)', 'False'],
        ],
      },
    ],
    output: 'Boolean',
    colour: CONDITION,
  },
  {
    type: 'pq_while',
    message0: 'lặp khi %1 %2 %3',
    args0: [
      { type: 'input_value', name: 'COND' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LOOP,
    tooltip: 'while điều_kiện: lặp lại các lệnh bên trong chừng nào điều kiện còn đúng.',
  },
  {
    type: 'pq_for_each',
    message0: 'với mỗi %1 trong %2 %3 %4',
    args0: [
      { type: 'field_input', name: 'VAR', text: 'x' },
      { type: 'input_value', name: 'LIST' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'DO' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LOOP,
    tooltip: 'for x in xs: lấy lần lượt từng phần tử của danh sách cất vào x.',
  },
  {
    type: 'pq_append',
    message0: 'thêm %2 vào cuối %1',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'xs' },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LIST,
    tooltip: 'xs.append(giá trị): thêm một ngăn vào cuối danh sách.',
  },
  {
    type: 'pq_remove',
    message0: 'bỏ %2 khỏi %1',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'xs' },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LIST,
    tooltip:
      'xs.remove(giá trị): bỏ ngăn đầu tiên có giá trị này. Danh sách không có nó thì báo lỗi.',
  },
  {
    type: 'pq_len',
    message0: 'số phần tử của %1',
    args0: [{ type: 'input_value', name: 'A' }],
    output: 'Number',
    colour: LIST,
    tooltip: 'len(xs): danh sách có mấy ngăn.',
  },
  {
    type: 'pq_index',
    message0: '%1 ngăn số %2',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'xs' },
      { type: 'input_value', name: 'INDEX' },
    ],
    inputsInline: true,
    output: null,
    colour: LIST,
    tooltip: 'xs[i]: giá trị ở ngăn số i. Ngăn đầu là số 0.',
  },
  {
    type: 'pq_index_set',
    message0: 'đặt %1 ngăn số %2 = %3',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'xs' },
      { type: 'input_value', name: 'INDEX' },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: LIST,
    tooltip: 'xs[i] = giá trị: cất giá trị mới vào ngăn số i của danh sách.',
  },
  {
    type: 'pq_key_get',
    message0: '%1 ngăn " %2 "',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'hero' },
      { type: 'field_input', name: 'KEY', text: 'x' },
    ],
    output: null,
    colour: DICT,
    tooltip: 'hero["x"]: giá trị trong ngăn có tên x của hộp hero.',
  },
  {
    type: 'pq_key_set',
    message0: 'đặt %1 ngăn " %2 " = %3',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'hero' },
      { type: 'field_input', name: 'KEY', text: 'x' },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DICT,
    tooltip: 'hero["x"] = giá trị: cất giá trị mới vào ngăn có tên x của hộp hero.',
  },
  {
    type: 'pq_key_aug',
    message0: 'đổi %1 ngăn %2 %3 %4',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'hero' },
      { type: 'input_value', name: 'INDEX' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['+=', '+='],
          ['-=', '-='],
        ],
      },
      { type: 'input_value', name: 'VALUE' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    colour: DICT,
    tooltip:
      'hero["x"] += 2: cộng thêm 2 vào ngăn x. Danh sách cũng được: xs[0] -= 1 là bớt 1 ở ngăn số 0.',
  },
  {
    type: 'pq_key_pressed',
    message0: 'đang bấm Space / chạm?',
    output: 'Boolean',
    colour: EVENT,
    tooltip: 'key_pressed(): đúng (True) khi bấm Space hoặc chạm màn hình.',
  },
  {
    type: 'pq_key_held',
    message0: 'đang bấm phím %1 ?',
    args0: [
      {
        type: 'field_dropdown',
        name: 'KEY',
        options: KEYS.map((k) => [KEY_LABEL[k], k]),
      },
    ],
    output: 'Boolean',
    colour: EVENT,
    tooltip: 'key_pressed("left"): đúng (True) khi đang giữ phím đó.',
  },
  {
    type: 'pq_mouse_x',
    message0: 'x của chuột',
    output: 'Number',
    colour: EVENT,
    tooltip: 'mouse_x(): chuột hay ngón tay đang ở x bao nhiêu.',
  },
  {
    type: 'pq_mouse_y',
    message0: 'y của chuột',
    output: 'Number',
    colour: EVENT,
    tooltip: 'mouse_y(): chuột hay ngón tay đang ở y bao nhiêu.',
  },
  {
    type: 'pq_clicked',
    message0: 'vừa bấm chuột / chạm?',
    output: 'Boolean',
    colour: EVENT,
    tooltip: 'clicked(): đúng (True) trong một khung hình, lúc vừa bấm chuột hay chạm vào sân.',
  },
  {
    type: 'pq_play_sound',
    message0: 'phát tiếng %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'SOUND',
        options: SOUNDS.map((s) => [`${SOUND_LABEL[s]} (${s})`, s]),
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: SOUND,
    tooltip: 'play_sound("flap"): phát một tiếng ngắn, một lần.',
  },
  {
    type: 'pq_play_music',
    message0: 'bật nhạc %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'MUSIC',
        options: MUSIC.map((m) => [`${MUSIC_LABEL[m]} (${m})`, m]),
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: SOUND,
    tooltip: 'play_music("happy"): bật nhạc nền, phát lặp lại tới khi tắt nhạc hoặc bấm Dừng.',
  },
  {
    type: 'pq_stop_music',
    message0: 'tắt nhạc',
    previousStatement: null,
    nextStatement: null,
    colour: SOUND,
    tooltip: 'stop_music(): tắt nhạc nền.',
  },
  {
    type: 'pq_random',
    message0: 'số ngẫu nhiên từ %1 đến %2',
    args0: [
      { type: 'input_value', name: 'A' },
      { type: 'input_value', name: 'B' },
    ],
    inputsInline: true,
    output: 'Number',
    colour: VALUE,
  },
  {
    type: 'pq_def',
    message0: 'tự đặt lệnh %1 ( %2 ) %3 %4',
    args0: [
      { type: 'field_input', name: 'NAME', text: 'draw_bird' },
      { type: 'field_input', name: 'PARAMS', text: '' },
      { type: 'input_dummy' },
      { type: 'input_statement', name: 'BODY' },
    ],
    // A file is one stack of statements (variables, then def update, then def draw…), so def chains too.
    previousStatement: null,
    nextStatement: null,
    colour: FUNCTION,
    tooltip:
      'def tên(tham số): gom các lệnh lại dưới một cái tên. Tham số (ví dụ x, y) là chỗ nhận số khi gọi.',
  },
  {
    type: 'pq_return',
    message0: 'trả về %1',
    args0: [{ type: 'input_value', name: 'VALUE' }],
    previousStatement: null,
    // Python allows lines after return (they never run); without this the blocks cannot hold them.
    nextStatement: null,
    colour: FUNCTION,
    tooltip:
      'return: lệnh tự đặt gửi một kết quả về chỗ đã gọi nó. Để trống ô thì lệnh dừng luôn ở đây.',
  },
  {
    type: 'pq_raw_expr',
    message0: '%1',
    args0: [{ type: 'field_input', name: 'CODE', text: '' }],
    output: null,
    colour: RAW,
    tooltip: 'Code chữ: phần này chưa có khối, sửa ở khung Python.',
  },
];

type RawBlock = Block & { code: string; renderLines(): void };

/** "Code chữ": a statement we have no block for, shown line by line and kept exactly (ADR 0003). */
const RAW_BLOCK = {
  init(this: RawBlock) {
    this.code = '';
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour(RAW);
    this.setTooltip('Code chữ: phần này chưa có khối, sửa ở khung Python.');
    this.renderLines();
  },
  renderLines(this: RawBlock) {
    for (const input of [...this.inputList]) this.removeInput(input.name);
    // A blank line or a comment is not code to worry about: show it quietly.
    if (this.code.trim() === '') {
      this.setColour(BLANK);
      this.appendDummyInput('L0').appendField(new Blockly.FieldLabelSerializable('dòng trống'));
      return;
    }
    this.setColour(this.code.trimStart().startsWith('#') ? COMMENT : RAW);
    const lines = this.code.split('\n');
    lines.forEach((line, i) => {
      this.appendDummyInput(`L${String(i)}`).appendField(
        new Blockly.FieldLabelSerializable(line.replace(/ /g, ' ')),
      );
    });
  },
  saveExtraState(this: RawBlock) {
    return { code: this.code };
  },
  loadExtraState(this: RawBlock, state: { code?: string }) {
    this.code = state.code ?? '';
    this.renderLines();
  },
};

type CallBlock = Block & { fnName: string; params: string[]; renderInputs(): void };
type ChainBlock = Block & { elifs: number; hasElse: boolean; renderInputs(): void };
type ListBlock = Block & { items: number; renderInputs(): void };

/** [a, b, c]: a list with a fixed number of slots (extraState { items }). */
const LIST_BLOCK = {
  init(this: ListBlock) {
    this.items = 3;
    this.setOutput(true);
    this.setInputsInline(true);
    this.setColour(LIST);
    this.setTooltip('Danh sách: một hộp có nhiều ngăn đánh số từ 0.');
    this.renderInputs();
  },
  renderInputs(this: ListBlock) {
    for (const input of [...this.inputList]) this.removeInput(input.name);
    this.appendDummyInput('OPEN').appendField('danh sách [');
    for (let i = 0; i < this.items; i++) this.appendValueInput(`ITEM${String(i)}`);
    this.appendDummyInput('CLOSE').appendField(']');
  },
  saveExtraState(this: ListBlock) {
    return { items: this.items };
  },
  loadExtraState(this: ListBlock, state: { items?: number }) {
    this.items = state.items ?? 3;
    this.renderInputs();
  },
};

/** The names a fresh dict block starts with; the child types their own. */
const DICT_KEYS = ['x', 'y', 'hp'];

/** {"x": 300, "hp": 5}: a box with a fixed number of named slots (extraState { items }, fields KEY0…). */
const DICT_BLOCK = {
  init(this: ListBlock) {
    this.items = DICT_KEYS.length;
    this.setOutput(true);
    this.setInputsInline(true);
    this.setColour(DICT);
    this.setTooltip(
      'Hộp có tên (dict): mỗi ngăn có một tên. {"x": 300, "hp": 5} có ngăn x và ngăn hp.',
    );
    this.renderInputs();
  },
  renderInputs(this: ListBlock) {
    for (const input of [...this.inputList]) this.removeInput(input.name);
    this.appendDummyInput('OPEN').appendField('hộp có tên {');
    for (let i = 0; i < this.items; i++)
      this.appendValueInput(`ITEM${String(i)}`)
        .appendField('"')
        .appendField(new Blockly.FieldTextInput(DICT_KEYS[i] ?? ''), `KEY${String(i)}`)
        .appendField('" :');
    this.appendDummyInput('CLOSE').appendField('}');
  },
  saveExtraState(this: ListBlock) {
    return { items: this.items };
  },
  loadExtraState(this: ListBlock, state: { items?: number }) {
    this.items = state.items ?? DICT_KEYS.length;
    this.renderInputs();
  },
};

/** if … elif … elif … else: one block for the whole chain (extraState { elifs, else }). */
const IF_CHAIN_BLOCK = {
  init(this: ChainBlock) {
    this.elifs = 1;
    this.hasElse = true;
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setInputsInline(true);
    this.setColour(CONDITION);
    this.setTooltip(
      'if … elif … else: thử từng điều kiện từ trên xuống, gặp cái đúng đầu tiên thì làm.',
    );
    this.renderInputs();
  },
  renderInputs(this: ChainBlock) {
    for (const input of [...this.inputList]) this.removeInput(input.name);
    for (let i = 0; i <= this.elifs; i++) {
      this.appendValueInput(`COND${String(i)}`).appendField(i === 0 ? 'nếu' : 'không thì nếu');
      this.appendDummyInput(`THEN${String(i)}`).appendField('thì');
      this.appendStatementInput(`DO${String(i)}`);
    }
    if (this.hasElse) this.appendStatementInput('ELSE').appendField('không thì');
  },
  saveExtraState(this: ChainBlock) {
    return { elifs: this.elifs, else: this.hasElse };
  },
  loadExtraState(this: ChainBlock, state: { elifs?: number; else?: boolean }) {
    this.elifs = state.elifs ?? 1;
    this.hasElse = state.else ?? true;
    this.renderInputs();
  },
};

/**
 * Calls one of the child's own functions (def): the label is its name, one input per parameter. The toolbox
 * offers one for every def in the code, like Scratch's "My Blocks".
 */
const CALL_BLOCK = {
  init(this: CallBlock) {
    this.fnName = 'draw_bird';
    this.params = [];
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setInputsInline(true);
    this.setColour(FUNCTION);
    this.setTooltip('Gọi một lệnh em tự đặt. Các ô là số gửi vào tham số.');
    this.renderInputs();
  },
  renderInputs(this: CallBlock) {
    for (const input of [...this.inputList]) this.removeInput(input.name);
    this.appendDummyInput('HEAD').appendField(
      new Blockly.FieldLabelSerializable(`📞 ${this.fnName}`),
    );
    this.params.forEach((p, i) => {
      this.appendValueInput(`ARG${String(i)}`).appendField(p);
    });
  },
  saveExtraState(this: CallBlock) {
    return { name: this.fnName, params: this.params };
  },
  loadExtraState(this: CallBlock, state: { name?: string; params?: string[] }) {
    this.fnName = state.name ?? '';
    this.params = state.params ?? [];
    this.renderInputs();
  },
};

/** A call of the child's own function that gives back a value (it has return): usable inside if, =, … */
const CALL_EXPR_BLOCK = {
  ...CALL_BLOCK,
  init(this: CallBlock) {
    this.fnName = 'inside';
    this.params = [];
    this.setOutput(true);
    this.setInputsInline(true);
    this.setColour(FUNCTION);
    this.setTooltip('Gọi một lệnh em tự đặt có return: nó tính ra một giá trị.');
    this.renderInputs();
  },
};

export const BLOCK_TYPES = [
  ...JSON_DEFS.map((d) => d.type),
  'pq_raw',
  'pq_call',
  'pq_call_expr',
  'pq_if_chain',
  'pq_list',
  'pq_dict',
] as const;

let registered = false;

/** Registers PyQuest blocks once. Safe to call from tests and from the page. */
export function registerBlocks(): void {
  if (registered) return;
  Blockly.common.defineBlocksWithJsonArray(JSON_DEFS);
  Blockly.Blocks['pq_raw'] = RAW_BLOCK;
  Blockly.Blocks['pq_call'] = CALL_BLOCK;
  Blockly.Blocks['pq_call_expr'] = CALL_EXPR_BLOCK;
  Blockly.Blocks['pq_if_chain'] = IF_CHAIN_BLOCK;
  Blockly.Blocks['pq_list'] = LIST_BLOCK;
  Blockly.Blocks['pq_dict'] = DICT_BLOCK;
  registered = true;
}

/** A call block's function name and parameters, for the generator. */
export function callOf(block: Block): { name: string; params: string[] } {
  const b = block as CallBlock;
  return { name: b.fnName, params: b.params };
}

/** How many slots a list or dict block has, for the generator. */
export function itemsOf(block: Block): number {
  return (block as ListBlock).items;
}

/** An if/elif/else block's shape, for the generator. */
export function chainOf(block: Block): { elifs: number; hasElse: boolean } {
  const b = block as ChainBlock;
  return { elifs: b.elifs, hasElse: b.hasElse };
}

/** The raw block's code, for the generator. */
export function rawCode(block: Block): string {
  return (block as RawBlock).code;
}
