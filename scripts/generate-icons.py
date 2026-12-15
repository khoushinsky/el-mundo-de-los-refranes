"""Generate the game's pixel-book app icons using Python's standard library."""
from pathlib import Path
from struct import pack
from zlib import compress, crc32

BOOK = (
    '................',
    '.............g..',
    '............ggg.',
    '.oooo..ooooo.g..',
    'occqooooqccco...',
    'occccooccccco...',
    'ocrccocrcrcco...',
    'occrcoocercco...',
    'occccooccrcco...',
    'ocrcrooccccco...',
    'occccoocrcrco...',
    'occqooooqccco...',
    '.oooo..ooooo....',
    '..rrrrrrrrr.....',
    '................',
    '................',
)
COLORS = {'.': '#344c3d', 'o': '#588268', 'c': '#f8e8b8', 'q': '#f3d783',
          'r': '#bd7943', 'e': '#d8a74c', 'g': '#f7d37b'}


def chunk(kind, data):
    return pack('!I', len(data)) + kind + data + pack('!I', crc32(kind + data))


for size in (192, 512):
    scale = size // 24
    offset = (size - len(BOOK) * scale) // 2
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            row = (y - offset) // scale
            col = (x - offset) // scale
            code = BOOK[row][col] if 0 <= row < 16 and 0 <= col < 16 else '.'
            pixels.extend(bytes.fromhex(COLORS[code][1:]))
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', pack('!2I5B', size, size, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', compress(pixels, 9)) + chunk(b'IEND', b'')
    Path(f'public/icon-{size}.png').write_bytes(png)
