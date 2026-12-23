"""Health Path simgelerini piksel biçiminde üretir."""
import struct
import zlib
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / 'public'


def png_chunk(kind, data):
    return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', zlib.crc32(kind + data) & 0xffffffff)


def create_icon(size):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            px, py = x * 32 // size, y * 32 // size
            color = (23, 60, 59)
            if 3 <= px < 29 and 3 <= py < 29:
                color = (40, 98, 91)
            if (3 <= px < 29 and 3 <= py < 5) or (3 <= px < 5 and 3 <= py < 29):
                color = (82, 126, 114)
            if ((5 <= px < 9 or 12 <= px < 16) and 8 <= py < 24
                or 5 <= px < 16 and 14 <= py < 18
                or 19 <= px < 23 and 8 <= py < 24
                or 23 <= px < 27 and 8 <= py < 20
                or 27 <= px < 29 and 10 <= py < 18):
                color = (242, 210, 138)
            if 23 <= px < 26 and 12 <= py < 16:
                color = (40, 98, 91)
            rows.extend(color)
    header = struct.pack('!2I5B', size, size, 8, 2, 0, 0, 0)
    data = b'\x89PNG\r\n\x1a\n' + png_chunk(b'IHDR', header)
    data += png_chunk(b'IDAT', zlib.compress(rows)) + png_chunk(b'IEND', b'')
    (PUBLIC / f'icon-{size}.png').write_bytes(data)


for dimension in (180, 192, 512):
    create_icon(dimension)
