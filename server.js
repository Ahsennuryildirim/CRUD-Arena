const express = require('express');
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;
const PIN = process.env.ADMIN_PIN || '2468';
app.use(express.json({limit:'50kb'}));
app.use(express.static(path.join(__dirname,'public')));
let openedStage = 1;
let students = {};
let events = [];
const tasks = [
 {
   title: 'Görev 1 — Personelleri listele (READ)',
   prompt: 'Personel tablosundaki tüm kayıtları getirmek için çoklu kayıt sorgusu kullan. Boşluklara doğru metodu ve sıralama alanını yaz.',
   starter: `const personeller = await prisma.personel.________({
  orderBy: {
    ________: 'asc'
  }
});`,
   expected: ['findMany', 'id'],
   action: 'read'
 },
 {
   title: 'Görev 2 — Personel ekle (CREATE)',
   prompt: 'Deniz Kaya isimli personeli Bilgi İşlem departmanına ekle. Yeni kayıt oluşturmak için kullanılan metodu ve verilerin gönderildiği nesnenin adını tamamla.',
   starter: `const yeniPersonel = await prisma.personel.________({
  ________: {
    ad: "Deniz",
    soyad: "Kaya",
    departman: "Bilgi İşlem"
  }
});`,
   expected: ['create', 'data'],
   action: 'create'
 },
 {
   title: 'Görev 3 — Personel güncelle (UPDATE)',
   prompt: 'ID değeri 3 olan personelin departmanını Ar-Ge olarak güncelle. Kayıt seçmek ve değişiklikleri uygulamak için kullanılan iki anahtar kelimeyi tamamla.',
   starter: `const duzenlenen = await prisma.personel.update({
  ________: {
    id: 3
  },
  ________: {
    departman: "Ar-Ge"
  }
});`,
   expected: ['where', 'data'],
   action: 'update'
 },
 {
   title: 'Görev 4 — Personel sil (DELETE)',
   prompt: 'ID değeri 2 olan personeli sil. Silme metodunu ve silinecek kaydın belirlendiği bölümü tamamla.',
   starter: `const silinen = await prisma.personel.________({
  ________: {
    id: 2
  }
});`,
   expected: ['delete', 'where'],
   action: 'delete'
 },
 {
   title: 'Görev 5 — Kalıcılığı kontrol et (READ)',
   prompt: 'Önceki işlemlerden sonra veritabanındaki güncel kayıtları yeniden getir. Çoklu kayıt sorgusunu ve sıralama alanını tamamla.',
   starter: `const personeller = await prisma.personel.________({
  orderBy: {
    ________: 'asc'
  }
});`,
   expected: ['findMany', 'id'],
   action: 'read'
 }
];
function publicState(){return {stage:openedStage, tasks:tasks.map((t,i)=>({title:t.title,prompt:t.prompt,starter:t.starter,stage:i+1})), students:Object.values(students).map(s=>({name:s.name,score:s.score,completed:s.completed})), events:events.slice(-20)}}
app.get('/api/state',(req,res)=>res.json(publicState()));
app.post('/api/join',(req,res)=>{let name=String(req.body.name||'').trim().slice(0,30); if(!name)return res.status(400).json({error:'Adını yaz.'}); if(!students[name])students[name]={name,score:0,completed:[],lastResult:''}; res.json({ok:true,name,state:publicState()});});
app.post('/api/admin/login', (req, res) => {
  if (String(req.body.pin || '') !== PIN) {
    return res.status(403).json({ error: 'PIN yanlış.' });
  }

  res.json({ ok: true });
});
app.post('/api/admin/open',(req,res)=>{if(String(req.body.pin||'')!==PIN)return res.status(403).json({error:'PIN yanlış.'}); const stage=Number(req.body.stage); if(!Number.isInteger(stage)||stage<1||stage>5)return res.status(400).json({error:'Aşama 1-5 arasında olmalı.'}); openedStage=stage; events.push(`Öğretmen ${stage}. aşamayı açtı.`);res.json(publicState());});
app.post('/api/admin/reset', (req,res)=>{if(String(req.body.pin||'')!==PIN)return res.status(403).json({error:'PIN yanlış.'});students={};openedStage=1;events.push('Sınıf ilerlemesi sıfırlandı.');res.json(publicState());});
app.post('/api/submit', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const stage = Number(req.body.stage);
  const code = String(req.body.code || '');

  if (!students[name])
    return res.status(400).json({ error: 'Önce adınla giriş yap.' });

  if (stage !== openedStage)
    return res.status(403).json({ error: 'Bu aşama öğretmen tarafından henüz açılmadı.' });

  const task = tasks[stage - 1];

  if (!task)
    return res.status(400).json({ error: 'Aşama bulunamadı.' });

  const normalized = code.replace(/\s+/g, ' ');
  const checks = task.expected.map(fragment =>
    normalized.includes(fragment)
  );

  if (checks.some(x => !x)) {
    return res.json({
      ok: false,
      message: 'Boşluklara yazdığın ifadeleri kontrol et.',
      checks: checks.map((ok, i) => ({
        fragment: task.expected[i],
        ok
      })),
      state: publicState()
    });
  }

  try {
    let result;

    // READ
    if (task.action === 'read') {
      result = await prisma.personel.findMany({
        orderBy: { id: 'asc' }
      });
    }

    // CREATE
    if (task.action === 'create') {
      const mevcut = await prisma.personel.findFirst({
        where: {
          ad: 'Deniz',
          soyad: 'Kaya'
        }
      });

      if (!mevcut) {
        result = await prisma.personel.create({
          data: {
            ad: 'Deniz',
            soyad: 'Kaya',
            departman: 'Bilgi İşlem'
          }
        });
      } else {
        result = mevcut;
      }
    }

    // UPDATE
    if (task.action === 'update') {
      result = await prisma.personel.update({
        where: { id: 3 },
        data: { departman: 'Ar-Ge' }
      });
    }

    // DELETE
    if (task.action === 'delete') {
      result = await prisma.personel.delete({
        where: { id: 2 }
      });
    }

    students[name].completed = [
      ...new Set([...students[name].completed, stage])
    ];

    students[name].score = students[name].completed.length;
    students[name].lastResult = task.action;

    events.push(`${name}, ${stage}. aşamayı tamamladı.`);

    const rows = await prisma.personel.findMany({
      orderBy: { id: 'asc' }
    });

    res.json({
      ok: true,
      message: 'Sorgu PostgreSQL üzerinde çalıştırıldı! Veritabanı sonucu aşağıda.',
      result,
      rows,
      state: publicState()
    });

  } catch (e) {
    res.status(500).json({
      ok: false,
      message: 'Prisma/PostgreSQL işlem hatası. Bağlantı ve veritabanı tablolarını kontrol edin.',
      detail: e.message
    });
  }
});
app.get('/api/rows',async(req,res)=>{try{res.json(await prisma.personel.findMany({orderBy:{id:'asc'}}));}catch(e){res.status(500).json({error:e.message});}});
app.listen(PORT, async () => {
  console.log(`CRUD Arena hazır: http://localhost:${PORT}`);

  try {
    const baslangicPersonelleri = [
      { ad: 'Ayşe', soyad: 'Demir', departman: 'İnsan Kaynakları' },
      { ad: 'Mehmet', soyad: 'Yılmaz', departman: 'Muhasebe' },
      { ad: 'Zeynep', soyad: 'Kaya', departman: 'Yazılım' },
      { ad: 'Burak', soyad: 'Şahin', departman: 'Pazarlama' },
      { ad: 'Elif', soyad: 'Çelik', departman: 'Bilgi İşlem' }
    ];

    for (const personel of baslangicPersonelleri) {
      const mevcut = await prisma.personel.findFirst({
        where: {
          ad: personel.ad,
          soyad: personel.soyad
        }
      });

      if (!mevcut) {
        await prisma.personel.create({
          data: personel
        });
      }
    }

    console.log('Başlangıç personelleri kontrol edildi.');
  } catch (e) {
    console.log('Veritabanı başlangıç işlemi başarısız:', e.message);
  }
});
process.on('SIGINT',async()=>{await prisma.$disconnect();process.exit(0)});
