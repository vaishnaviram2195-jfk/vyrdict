// Fixed, curated newsletter photos; no caller-supplied network destinations.
const photos = {
  "perfume": "https://i.ebayimg.com/images/g/~eIAAeSwv89qtLuS/s-l1600.webp",
  "salt-chair": "https://www.ignant.com/wp-content/uploads/2019/10/ignant-design-gregory-beson-salt-chair-01-1440x1799.jpg",
  "kettlebell": "https://images.squarespace-cdn.com/content/v1/50e06d13e4b0a05702aea12f/67d2dbd0-c59f-4498-b9fb-5ac12113ebfd/Pent-Fitness-Lova-Kettlebells-with-Swarovski-Crystals-Gold.jpg",
  "watch": "https://media-assets.grailed.com/prd/listing/temp/1efdc8e0d46242a8b7c02742092d91ec",
  "ping-pong": "https://www.citco.it/cdn/shop/files/DON_TLOSEYOURMARBLES_01_79f7f15e-484a-4114-a16d-7c91fc7f80ea.jpg?v=1778173146&width=1200",
  "pill-box": "https://summerbuns.com/cdn/shop/files/1_800x.png?v=1778818830"
};
module.exports=async function(req,res){
 const id=typeof req.query?.id==='string'?req.query.id:'';
 if(!Object.prototype.hasOwnProperty.call(photos,id))return res.status(404).send('Unknown newsletter image');
 if(req.method!=='GET'&&req.method!=='HEAD')return res.status(405).end();
 try {
   const u=new URL(photos[id]);
   const r=await fetch(u,{redirect:'follow',headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36','accept':'image/jpeg,image/png,image/webp;q=0.7,*/*;q=0.1','referer':u.origin+'/'}});
   const type=(r.headers.get('content-type')||'').split(';')[0].toLowerCase();
   if(!r.ok||!['image/jpeg','image/png','image/webp','image/gif'].includes(type))return res.status(502).send('Email-compatible image unavailable');
   const b=Buffer.from(await r.arrayBuffer());if(!b.length||b.length>3500000)return res.status(502).send('Invalid image size');
   res.setHeader('Content-Type',type);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','public,max-age=3600,s-maxage=86400,stale-while-revalidate=86400');return res.status(200).send(b);
 }catch{return res.status(502).send('Image unavailable')}
};