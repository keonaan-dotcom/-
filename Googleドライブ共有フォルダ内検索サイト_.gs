function doGet() {
  var template = HtmlService.createTemplateFromFile("index");
  
  var folderId = "Googleドライブ共有フォルダID"; // ★ここを書き換えてください★
  var cache = CacheService.getScriptCache();
  var cacheKey = "pdf_list_v2" + folderId;
  var cachedData = cache.get(cacheKey);
  
  if (cachedData) {
    // キャッシュ（メモ）があればそれを使う（一瞬で表示）
    template.filesData = JSON.parse(cachedData);
  } else {
    // もしメモが消えていたら、その場で取得してメモを作り直す
    template.filesData = fetchAndCacheFiles(folderId);
  }
  
  var out = template.evaluate();
  out.setTitle("タイトル");
  out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return out;
}

// ▼ ロボットが定期的に実行する関数 ▼
function updateCache() {
  var folderId = "1KckdJay07cWzJ3NMPvTecRlnU0QSBodl"; // ★ここも同じIDに書き換えてください★
  fetchAndCacheFiles(folderId);
}

// ドライブからデータを取得してメモを残す共通の処理
function fetchAndCacheFiles(folderId) {
  var list = [];
  var pageToken = null;
  
  do {
    try {
      var response = Drive.Files.list({
        q: "'" + folderId + "' in parents and mimeType='application/pdf' and trashed=false",
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
        corpora: "allDrives",
        pageToken: pageToken,
        pageSize: 1000,
        fields: "nextPageToken, files(id, name, webViewLink, modifiedTime)"
      });
      
      var items = response.files || [];
      
      for (var i = 0; i < items.length; i++) {
        var f = items[i];
        var d = new Date(f.modifiedTime);
        var y = d.getFullYear();
        var m = ("0" + (d.getMonth() + 1)).slice(-2);
        var day = ("0" + d.getDate()).slice(-2);
        
        list.push({ 
          id: f.id, 
          name: f.name, 
          url: f.webViewLink,
          dateString: y + "/" + m + "/" + day,
          timestamp: d.getTime() // ★日時の並び替え用にデータを追加
        });
      }
      pageToken = response.nextPageToken;
    } catch (e) {
      console.error(e);
      break; 
    }
  } while (pageToken);

  list.sort(function(a, b) {
    return b.name.localeCompare(a.name, "ja");
  });
  
  try {
    var cache = CacheService.getScriptCache();
    var cacheKey = "pdf_list_v2" + folderId;
    cache.put(cacheKey, JSON.stringify(list), 21600);
  } catch (e) {}
  
  return list;
}
