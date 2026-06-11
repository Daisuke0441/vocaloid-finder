// === VOCALOID FINDER API ===
// このコードをGoogle Apps Scriptに貼り付けてください
//
// 手順:
// 1. スプシ「VOCALOID FINDER - Songs DB」を開く
// 2. メニュー「拡張機能」→「Apps Script」
// 3. コード.gs の内容をこのコードで置き換える
// 4. 「デプロイ」→「新しいデプロイ」
// 5. 種類: 「ウェブアプリ」
// 6. アクセスできるユーザー: 「全員」
// 7. デプロイ → URLをコピー

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('songs');
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var songs = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    songs.push({
      title: row[0],
      artist: row[1],
      youtube: row[2],
      tags: row[3] ? row[3].split(',').map(function(t) { return t.trim(); }) : []
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ songs: songs }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('songs');
  var body = JSON.parse(e.postData.contents);

  var title = (body.title || '').trim();
  var artist = (body.artist || '').trim();
  var youtube = (body.youtube || '').trim();
  var tags = body.tags || [];

  if (!title || !youtube) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false, error: '曲名とYouTube URLは必須です'
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // YouTube URL重複チェック
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][2] === youtube) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false, error: 'この曲は既に登録されています'
      })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  sheet.appendRow([title, artist, youtube, tags.join(',')]);

  return ContentService.createTextOutput(JSON.stringify({
    success: true, message: '曲を追加しました'
  })).setMimeType(ContentService.MimeType.JSON);
}
