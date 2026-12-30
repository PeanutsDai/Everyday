#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <sqlite3.h>

@interface Planner : NSObject <NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKUIDelegate, WKNavigationDelegate>
@end
@implementation Planner {
    NSWindow *window;
    WKWebView *web;
    sqlite3 *db;
    BOOL testing, english;
    NSURL *page;
}
- (BOOL)openDatabase {
    NSFileManager *fm=NSFileManager.defaultManager;
    NSURL *root=testing ? [NSURL fileURLWithPath:NSTemporaryDirectory()] :
        [fm URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject;
    NSURL *dir=[root URLByAppendingPathComponent:testing ? NSUUID.UUID.UUIDString : @"Everyday"];
    if (![fm createDirectoryAtURL:dir withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions:@0700} error:nil])return NO;
    if(sqlite3_open([dir URLByAppendingPathComponent:@"everyday.sqlite"].fileSystemRepresentation,&db)!=SQLITE_OK)return NO;
    sqlite3_busy_timeout(db,3000);
    if(sqlite3_exec(db,"CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY,revision INTEGER NOT NULL,projects TEXT NOT NULL);"
        "INSERT OR IGNORE INTO workspace VALUES(1,0,'[]');",NULL,NULL,NULL)!=SQLITE_OK)return NO;
    NSURL *backup=[dir URLByAppendingPathComponent:@"before-1.1.sqlite"];
    if(![fm fileExistsAtPath:backup.path]){
        sqlite3_stmt *legacy=NULL;
        if(sqlite3_prepare_v2(db,"SELECT 1 FROM workspace,json_each(projects) p,json_each(p.value,'$.entries') e WHERE json_type(e.value,'$.tasks')='array' LIMIT 1",-1,&legacy,NULL)!=SQLITE_OK)return NO;
        int result=sqlite3_step(legacy);
        sqlite3_finalize(legacy);
        if(result==SQLITE_ROW){
            sqlite3_stmt *copy=NULL;
            if(sqlite3_prepare_v2(db,"VACUUM INTO ?",-1,&copy,NULL)!=SQLITE_OK)return NO;
            sqlite3_bind_text(copy,1,backup.path.UTF8String,-1,SQLITE_TRANSIENT);
            int copied=sqlite3_step(copy);
            sqlite3_finalize(copy);
            if(copied!=SQLITE_DONE)return NO;
        }else if(result!=SQLITE_DONE)return NO;
    }
    return YES;
}
- (int)write:(NSArray *)items revision:(NSNumber *)rev {
    NSData *data=[NSJSONSerialization dataWithJSONObject:items options:0 error:nil];
    sqlite3_stmt *stmt=NULL;
    if(!data || sqlite3_prepare_v2(db,"UPDATE workspace SET projects=?,revision=revision+1 WHERE id=1 AND revision=?",-1,&stmt,NULL)!=SQLITE_OK)return -1;
    sqlite3_bind_text(stmt,1,data.bytes,(int)data.length,SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt,2,rev.longLongValue);
    int result=sqlite3_step(stmt)==SQLITE_DONE ? sqlite3_changes(db) : -1;
    sqlite3_finalize(stmt);
    return result;
}
- (NSDictionary *)read {
    sqlite3_stmt *stmt=NULL;
    if(sqlite3_prepare_v2(db,"SELECT revision,projects FROM workspace WHERE id=1",-1,&stmt,NULL)!=SQLITE_OK)return nil;
    if(sqlite3_step(stmt)!=SQLITE_ROW){sqlite3_finalize(stmt);return nil;}
    NSNumber *rev=@(sqlite3_column_int64(stmt,0));
    NSData *data=[NSData dataWithBytes:sqlite3_column_text(stmt,1) length:sqlite3_column_bytes(stmt,1)];
    sqlite3_finalize(stmt);
    NSArray *items=[NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
    if(![items isKindOfClass:NSArray.class])return nil;
    double cutoff=NSDate.date.timeIntervalSince1970*1000-2592000000.;
    NSMutableArray *kept=[NSMutableArray array];
    for(NSDictionary *item in items){
        if([item[@"mode"] intValue]==2 && [item[@"deleted"] doubleValue]<=cutoff)continue;
        [kept addObject:item];
    }
    if(kept.count!=items.count){
        if([self write:kept revision:rev]!=1)return nil;
        rev=@(rev.longLongValue+1);
    }
    return @{@"revision":rev,@"projects":kept};
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id,NSString *))reply {
    if(!msg.frameInfo.mainFrame || ![web.URL.path isEqual:page.path]){reply(nil,@"Invalid page");return;}
    if([msg.name isEqual:@"preferences"]){
        if(![msg.body isKindOfClass:NSDictionary.class]){reply(nil,@"Invalid preferences");return;}
        NSDictionary *settings=msg.body;
        if(!testing)[NSUserDefaults.standardUserDefaults setObject:settings forKey:@"EverydayPreferences"];
        [self applySettings:settings];
        reply(@YES,nil);return;
    }
    if([msg.name isEqual:@"printPage"]){
        NSPrintInfo *info=[NSPrintInfo.sharedPrintInfo copy];
        info.paperSize=NSMakeSize(595.28,841.89);
        info.orientation=NSPaperOrientationPortrait;
        info.leftMargin=info.rightMargin=31;
        info.topMargin=info.bottomMargin=28;
        info.horizontalPagination=NSPrintingPaginationModeFit;
        info.verticallyCentered=NO;
        NSPrintOperation *op=[web printOperationWithPrintInfo:info];
        op.canSpawnSeparateThread=YES;
        [op runOperationModalForWindow:window delegate:nil didRunSelector:NULL contextInfo:NULL];
        reply(@YES,nil);return;
    }
    if(msg.body!=NSNull.null){
        NSDictionary *s=msg.body;
        if(![s isKindOfClass:NSDictionary.class] || ![s[@"projects"] isKindOfClass:NSArray.class] || ![s[@"revision"] isKindOfClass:NSNumber.class]){reply(nil,@"Invalid data");return;}
        int result=[self write:s[@"projects"] revision:s[@"revision"]];
        if(result<0){reply(nil,@"Write failed");return;}
        if(!result){reply(@{@"conflict":@YES},nil);return;}
    }
    NSDictionary *snapshot=[self read];
    reply(snapshot,snapshot?nil:@"Read failed");
}
- (void)backToDaily:(id)sender {
    [web evaluateJavaScript:@"if(!document.querySelector('dialog[open],main[inert]')) document.querySelector('.back-daily')?.click()" completionHandler:nil];
}
- (void)applySettings:(NSDictionary *)settings {
    english=[settings[@"language"] isEqual:@"en"];
    NSString *theme=settings[@"theme"];
    NSApp.appearance=[theme isEqual:@"dark"] ? [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua] :
        [theme isEqual:@"light"] ? [NSAppearance appearanceNamed:NSAppearanceNameAqua] : nil;
    NSMenu *bar=[NSMenu new];
    NSMenu *app=[NSMenu new],*edit=[[NSMenu alloc] initWithTitle:(english?@"Edit":@"编辑")];
    [bar addItemWithTitle:@"" action:NULL keyEquivalent:@""].submenu=app;
    [bar addItemWithTitle:(english?@"Edit":@"编辑") action:NULL keyEquivalent:@""].submenu=edit;
    [app addItemWithTitle:(english?@"Quit Everyday":@"退出 Everyday") action:@selector(terminate:) keyEquivalent:@"q"];
    for(NSArray *item in @[@[(english?@"Undo":@"撤销"),@"undo:",@"z"],@[(english?@"Cut":@"剪切"),@"cut:",@"x"],@[(english?@"Copy":@"复制"),@"copy:",@"c"],@[(english?@"Paste":@"粘贴"),@"paste:",@"v"],@[(english?@"Select All":@"全选"),@"selectAll:",@"a"]])
        [edit addItemWithTitle:item[0] action:NSSelectorFromString(item[1]) keyEquivalent:item[2]];
    [edit addItem:[NSMenuItem separatorItem]];
    [edit addItemWithTitle:(english?@"Back to daily list":@"返回每日待办") action:@selector(backToDaily:) keyEquivalent:@"["].target=self;
    NSApp.mainMenu=bar;
}
- (void)applicationDidFinishLaunching:(NSNotification *)n {
    testing=[NSProcessInfo.processInfo.arguments containsObject:@"--self-test"];
    NSDictionary *settings=testing ? @{} : ([NSUserDefaults.standardUserDefaults dictionaryForKey:@"EverydayPreferences"]?:@{});
    english=[settings[@"language"] isEqual:@"en"];
    if(![self openDatabase]){
        if(testing)exit(2);
        NSAlert *a=[NSAlert new];a.messageText=english?@"Cannot open Everyday. Check disk space and file permissions.":@"无法打开 Everyday 数据库，请检查文件权限和磁盘空间。";[a runModal];[NSApp terminate:nil];return;
    }
    [self applySettings:settings];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    config.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    for(NSString *name in @[@"workspace",@"printPage",@"preferences"])
        [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:name];
    NSData *encoded=[NSJSONSerialization dataWithJSONObject:settings options:0 error:nil];
    NSString *json=[[NSString alloc] initWithData:encoded encoding:NSUTF8StringEncoding];
    NSString *init=[@"window.everydaySettings=" stringByAppendingString:json];
    [config.userContentController addUserScript:[[WKUserScript alloc] initWithSource:init injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    [config.userContentController addUserScript:[[WKUserScript alloc] initWithSource:@"window.print=()=>window.webkit.messageHandlers.printPage.postMessage(null)" injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    window=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,1050,740) styleMask:15 backing:NSBackingStoreBuffered defer:NO];
    window.title=@"Everyday";window.releasedWhenClosed=NO;window.minSize=NSMakeSize(390,480);
    web=[[WKWebView alloc] initWithFrame:window.contentView.bounds configuration:config];
    web.UIDelegate=self;web.navigationDelegate=self;window.contentView=web;
    [window center];
    if(!testing){[window makeKeyAndOrderFront:nil];[NSApp activateIgnoringOtherApps:YES];}
    NSURL *dir=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"web"];
    page=[dir URLByAppendingPathComponent:@"index.html"];
    [web loadFileURL:page allowingReadAccessToURL:dir];
    if(testing)dispatch_after(dispatch_time(DISPATCH_TIME_NOW,15*NSEC_PER_SEC),dispatch_get_main_queue(),^{exit(5);});
}
- (void)webView:(WKWebView *)w decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    NSURL *url=action.request.URL;
    handler(url.fileURL && [url.path isEqual:page.path]?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)w didFinishNavigation:(WKNavigation *)nav {
    if(!testing)return;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),dispatch_get_main_queue(),^{
        [w callAsyncJavaScript:@"const api=webkit.messageHandlers.workspace; const s=await api.postMessage(null); if(s.projects.length||!document.querySelector('.empty')||!document.querySelector('nav .brand-icon'))return false; document.querySelector('nav .primary').click(); await new Promise(r=>setTimeout(r,80)); const f=document.querySelector('form'); f.elements.title.value='Test'; f.requestSubmit(); await new Promise(r=>setTimeout(r,300)); return (await api.postMessage(null)).projects[0].title==='Test' && !!document.querySelector('article')" arguments:@{} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *error){
            NSLog(@"UI + SQLite test: %@ %@",result,error);exit([result boolValue]?0:4);
        }];
    });
}
- (void)webView:(WKWebView *)w runJavaScriptAlertPanelWithMessage:(NSString *)msg initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))done {
    NSAlert *a=[NSAlert new];a.messageText=msg;[a runModal];done();
}
- (void)webView:(WKWebView *)w runJavaScriptConfirmPanelWithMessage:(NSString *)msg initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))done {
    NSAlert *a=[NSAlert new];a.messageText=msg;[a addButtonWithTitle:(english?@"Cancel":@"取消")];[a addButtonWithTitle:(english?@"OK":@"确定")];done([a runModal]==NSAlertSecondButtonReturn);
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app{return YES;}
- (void)applicationWillTerminate:(NSNotification *)n{sqlite3_close(db);}
@end
int main(int argc,const char **argv){
    @autoreleasepool{
        NSApplication *app=NSApplication.sharedApplication;
        Planner *delegate=[Planner new];app.delegate=delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];[app run];
        return delegate?0:1;
    }
}
