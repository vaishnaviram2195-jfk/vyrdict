const newsletterPhotos={"perfume":"https://i.ebayimg.com/images/g/~eIAAeSwv89qtLuS/s-l1600.webp","salt-chair":"https://www.ignant.com/wp-content/uploads/2019/10/ignant-design-gregory-beson-salt-chair-01-1440x1799.jpg","kettlebell":"https://images.squarespace-cdn.com/content/v1/50e06d13e4b0a05702aea12f/67d2dbd0-c59f-4498-b9fb-5ac12113ebfd/Pent-Fitness-Lova-Kettlebells-with-Swarovski-Crystals-Gold.jpg","watch":"https://media-assets.grailed.com/prd/listing/temp/1efdc8e0d46242a8b7c02742092d91ec","ping-pong":"https://www.citco.it/cdn/shop/files/DON_TLOSEYOURMARBLES_01_79f7f15e-484a-4114-a16d-7c91fc7f80ea.jpg?v=1778173146&width=1200","pill-box":"https://summerbuns.com/cdn/shop/files/1_800x.png?v=1778818830"};
module.exports=async function handler(req,res){
  try{
    const photo=typeof req.query?.newsletter==='string'&&Object.prototype.hasOwnProperty.call(newsletterPhotos,req.query.newsletter)?newsletterPhotos[req.query.newsletter]:null;
    const raw=photo||(Array.isArray(req.query?.url)?req.query.url[0]:req.query?.url);
    if(!raw)return res.status(400).send('Missing url');
    let u;
    try{u=new URL(raw)}catch{return res.status(400).send('Invalid url')}
    if(!/^https?:$/.test(u.protocol))return res.status(400).send('Unsupported protocol');
    const h=u.hostname.toLowerCase();
    if(h==='localhost'||h==='127.0.0.1'||h==='::1'||h.endsWith('.local')||/^10\./.test(h)||/^192\.168\./.test(h)||/^169\.254\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h))return res.status(403).send('Blocked host');

    const r=await fetch(u.toString(),{
      redirect:'follow',
      headers:{'user-agent':'Mozilla/5.0 VYRDICT/1.0','accept':photo?'image/jpeg,image/png,image/webp;q=0.8,*/*;q=0.1':'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'}
    });
    if(!r.ok)return res.status(r.status).send('Image fetch failed');
    const type=(r.headers.get('content-type')||'').toLowerCase();
    if(photo&&!/^image\/(jpeg|png|webp|gif)(;|$)/.test(type))return res.status(415).send('Email-compatible image unavailable');
    if(!type.startsWith('image/'))return res.status(415).send('Not an image');
    const buf=Buffer.from(await r.arrayBuffer());
    if(buf.length>8*1024*1024)return res.status(413).send('Image too large');
    res.setHeader('Content-Type',type.split(';')[0]);
    res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    res.setHeader('X-Content-Type-Options','nosniff');
    return res.status(200).send(buf);
  }catch(e){
    return res.status(502).send('Image proxy error');
  }
};
