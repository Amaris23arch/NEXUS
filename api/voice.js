function json(res,status,body){res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body));}

export default async function handler(req,res){
  if(req.method!=='POST') return json(res,405,{error:'Method not allowed'});
  try{
    const {audio,mimeType,language}=req.body||{};
    if(!audio||typeof audio!=='string') return json(res,400,{error:'Missing audio recording'});
    const apiKey=process.env.GEMINI_API_KEY;
    if(!apiKey) return json(res,500,{error:'Gemini voice transcription is not configured. Add GEMINI_API_KEY in Vercel → Settings → Environment Variables.'});
    const match=audio.match(/^data:([^;]+);base64,(.+)$/);
    const contentType=match?.[1]||mimeType||'audio/mp4';
    const base64=match?.[2]||audio;
    const prompt=`Transcribe the user's spoken request into plain text. Preserve names, dates, times, numbers, and intent. Do not answer the user. Return only the transcription text. User language: ${language||'auto-detect'}.`;
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent?key='+encodeURIComponent(apiKey),{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt},{inlineData:{mimeType:contentType,data:base64}}]}],generationConfig:{temperature:0}})
    });
    const data=await response.json();
    if(!response.ok) return json(res,response.status,{error:data?.error?.message||'Gemini transcription failed'});
    const transcript=data?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim()||'';
    return json(res,200,{transcript});
  }catch(err){
    console.error(err);
    return json(res,500,{error:'Voice transcription failed. Please try again.'});
  }
}
