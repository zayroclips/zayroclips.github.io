import test from 'node:test';
import assert from 'node:assert/strict';
import { retainPublicUploads } from '../scripts/youtube-public-status.mjs';

const fromChannel = (id, privacyStatus='public', channelId='channel') => ({id, snippet:{channelId, title:`YouTube ${id}`}, status:{privacyStatus}});
test('sync adds new uploads, keeps old public uploads outside RSS, and drops absent/nonpublic/foreign IDs', async () => {
  const result=await retainPublicUploads(['new','archived','missing','private','unlisted','foreign'].map(videoId=>({videoId})), 'channel', async()=>[
    fromChannel('new'),fromChannel('archived'),fromChannel('private','private'),fromChannel('unlisted','unlisted'),fromChannel('foreign','public','elsewhere')
  ]);
  assert.deepEqual(result.map(v=>v.videoId),['new','archived']);
});
test('sync checks every page of 50 and aborts on missing verification', async () => {
  const ids=Array.from({length:65},(_,i)=>({videoId:`v${i}`})); const chunks=[];
  await assert.rejects(retainPublicUploads(ids,'channel',async batch=>{
    chunks.push(batch.length);
    if(chunks.length===2)throw new Error('unavailable');
    return batch.map(id=>fromChannel(id));
  }),/unavailable/);
  assert.deepEqual(chunks,[50,15]);
  await assert.rejects(retainPublicUploads(ids,'channel',async()=>[]),/No public videos confirmed/);
});
