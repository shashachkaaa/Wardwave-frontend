import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const crc = (data) => {
    let v = 0xffffffff
    for (const byte of data) {
        v ^= byte
        for (let k = 0; k < 8; k++) v = (v >>> 1) ^ ((v & 1) ? 0xedb88320 : 0)
    }
    return (v ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const size = Buffer.alloc(4), sum = Buffer.alloc(4)
    size.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body))
    return Buffer.concat([size, body, sum])
}
const points = [[1.5,4.5],[4.5,12],[8,7],[11.5,12],[14.5,4.5]]
const distance = (x,y,a,b) => {
    const dx=b[0]-a[0], dy=b[1]-a[1]
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
}
for (const n of [16,32,48,64,128,180,192,512]) {
    const data=Buffer.alloc(n*(1+n*3))
    for (let y=0;y<n;y++) for(let x=0;x<n;x++) {
        let coverage=0
        for(let sy=0;sy<3;sy++) for(let sx=0;sx<3;sx++) {
            const px=((x+(sx+.5)/3)*32/n-4)/1.5, py=((y+(sy+.5)/3)*32/n-4)/1.5
            if(points.slice(1).some((b,i)=>distance(px,py,points[i],b)<=1)) coverage++
        }
        const offset=y*(1+n*3)+1+x*3
        ;[21,26,35].forEach((v,i)=>{data[offset+i]=Math.round(v+([60,201,219][i]-v)*coverage/9)})
    }
    const header=Buffer.alloc(13)
    header.writeUInt32BE(n,0); header.writeUInt32BE(n,4); header[8]=8; header[9]=2
    writeFileSync('public/favicons/favicon-'+n+'x'+n+'.png', Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
}
