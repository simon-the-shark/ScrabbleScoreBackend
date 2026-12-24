import { crc32, deflateRawSync } from 'node:zlib'

/** A zip archive with a single file, which is all the app needs. */
export function zipFile(name: string, content: Buffer): Buffer {
  const fileName = Buffer.from(name)
  const data = deflateRawSync(content, { level: 9 })

  // What the local header and the central directory have in common.
  const common = Buffer.alloc(26)
  common.writeUInt16LE(20, 0) // version needed: 2.0
  common.writeUInt16LE(8, 4) // deflate
  common.writeUInt16LE(0x21, 8) // 1980-01-01, so that the output is reproducible
  common.writeUInt32LE(crc32(content), 10)
  common.writeUInt32LE(data.length, 14)
  common.writeUInt32LE(content.length, 18)
  common.writeUInt16LE(fileName.length, 22)

  const local = Buffer.concat([Buffer.from('PK\x03\x04'), common, fileName, data])
  const central = Buffer.concat([
    Buffer.from('PK\x01\x02'),
    Buffer.from([20, 0]), // version made by
    common,
    Buffer.alloc(14), // no comment, first disk, no attributes, offset 0
    fileName,
  ])
  const end = Buffer.alloc(22)
  end.write('PK\x05\x06', 'latin1')
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(central.length, 12)
  end.writeUInt32LE(local.length, 16)
  return Buffer.concat([local, central, end])
}
