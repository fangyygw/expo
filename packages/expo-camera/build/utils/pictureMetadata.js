// The HarmonyOS image encoder returns a new JPEG. Attach an Adobe XMP APP1
// packet without decoding the complete photograph again in JavaScript.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function xml(value) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
export function attachMetadata(header, jpeg, metadata) {
    if (!jpeg || header.length < 6 || header[0] !== 0xff || header[1] !== 0xd8 || header[2] !== 0xff)
        throw new Error('Expected an encoded JPEG');
    // Keep JFIF APP0 first when present. Its segment length includes the length bytes.
    const offset = header[3] === 0xe0 ? 4 + (header[4] << 8) + header[5] : 2;
    if (offset > header.length) {
        // The encoder's standard JFIF header is 18 bytes; no thumbnail is embedded.
        throw new Error('JPEG application header is longer than the supplied prefix');
    }
    const tiff = [
        'Artist',
        'Copyright',
        'DateTime',
        'ImageDescription',
        'Make',
        'Model',
        'Orientation',
        'Software',
    ]
        .filter((key) => typeof metadata[key] === 'string' || typeof metadata[key] === 'number')
        .map((key) => '<tiff:' + key + '>' + xml(String(metadata[key])) + '</tiff:' + key + '>')
        .join('');
    const packet = 'http://ns.adobe.com/xap/1.0/\0' +
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
        '<rdf:Description rdf:about="" xmlns:tiff="http://ns.adobe.com/tiff/1.0/" xmlns:expo="https://expo.dev/camera/1.0/">' +
        tiff +
        '<expo:metadata>' +
        xml(JSON.stringify(metadata)) +
        '</expo:metadata></rdf:Description></rdf:RDF></x:xmpmeta>';
    const payload = new TextEncoder().encode(packet);
    // Align the inserted segment to three bytes so the remaining JPEG base64
    // stays unchanged, even for multi-megabyte photos.
    const segmentLength = Math.ceil((4 + payload.length) / 3) * 3;
    if (segmentLength - 2 > 65535)
        throw new RangeError('Picture metadata exceeds the JPEG APP1 limit');
    const prefixLength = Math.ceil(offset / 3) * 3;
    if (header.length < prefixLength)
        throw new Error('Incomplete JPEG header');
    const bytes = new Uint8Array(prefixLength + segmentLength);
    bytes.set(header.slice(0, offset));
    bytes.set([0xff, 0xe1, (segmentLength - 2) >>> 8, (segmentLength - 2) & 255], offset);
    bytes.set(payload, offset + 4);
    bytes.fill(32, offset + 4 + payload.length, offset + segmentLength);
    bytes.set(header.slice(offset, prefixLength), offset + segmentLength);
    let prefix = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const word = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
        prefix +=
            alphabet.charAt(word >>> 18) +
                alphabet.charAt((word >>> 12) & 63) +
                alphabet.charAt((word >>> 6) & 63) +
                alphabet.charAt(word & 63);
    }
    return prefix + jpeg.slice((prefixLength / 3) * 4);
}
//# sourceMappingURL=pictureMetadata.js.map