"""Tạo bản tiếng Anh trong en/ từ bản tiếng Việt.
  python i18n/build.py extract   → i18n/missing.txt: câu chưa có bản dịch
  python i18n/build.py           → dựng en/, báo câu còn thiếu
Bản dịch: i18n/en.tsv, mỗi dòng "khoá<TAB>tiếng Anh". Khoá = 8 ký tự băm của câu gốc; "khoá@tên-file" để dịch riêng cho một file.
Thẻ có thuộc tính được thay bằng ‹1›…‹/1› hoặc ‹1/› (thẻ rỗng), giữ nguyên trong bản dịch.
"""
import re,glob,hashlib,sys,os,shutil
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
VI=re.compile(r"[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]",re.I)
# câu không dấu nhưng vẫn phải dịch
PLAIN=re.compile(r"\b(Tay|tay|Xem|Ca|Hai|ba|Ba|xong|Sang|trong|Trung|Tenpai thay|Trong|sang|nhau|Chi|Ron khi|hay|theo|Chia|chia|Bao|Thua|thua|Thanh|lui|Kim|thu|con|Con|cho|Cho|sau|Sau|chung|Khoa|Riichi ngay|Honitsu trong|kan khi|ai|Ai|gom|Gom|chanh|hoa|khi|Khi|trung|Bo|bo|la|La|an|cao|Kia|kia|xa|gia|ra|Ra|em|the|van|Dora hay|nhanh|Nhanh|them|nam|lên|Nam|qua|Qua|Lui|hon|Riichi mahjong t|vui|bung|Tanyao trong|Mua|tay thua|ngang|Ngang|trang|sao|Sao|toi|tung|rank|chua|Lan|Hoan|Thang|Tsumo khi)\b")
h=lambda s:hashlib.md5(s.encode()).hexdigest()[:8]
def need(s): return bool(VI.search(s) or (PLAIN.search(re.sub(r"<[^>]*>|‹[^›]*›","",s))))
TAG=re.compile(r"<(/?)(\w+)((?:\s[^<>]*)?)(/?)>")
def pack(s):
    """thẻ có thuộc tính → ‹n›"""
    tags=[];st=[];out=[];pos=0
    for m in TAG.finditer(s):
        out.append(s[pos:m.start()]); pos=m.end()
        if m.group(1):
            if st and st[-1][0]==m.group(2):
                _,n=st.pop(); out.append("</%s>"%m.group(2) if n is None else "‹/%d›"%n)
            else: out.append(m.group(0))
        elif m.group(2) in("br","img","input","hr"):
            if m.group(3).strip(): tags.append((m.group(0),"")); out.append("‹%d/›"%len(tags))
            else: out.append(m.group(0))
        elif m.group(3).strip():
            tags.append((m.group(0),"</%s>"%m.group(2))); st.append((m.group(2),len(tags))); out.append("‹%d›"%len(tags))
        else: st.append((m.group(2),None)); out.append(m.group(0))
    out.append(s[pos:]); r="".join(out)
    return re.sub(r"‹(\d+)›‹/\1›",r"‹\1/›",r),tags
def unpack(s,tags):
    s=re.sub(r"‹(\d+)/›",lambda m:tags[int(m.group(1))-1][0]+tags[int(m.group(1))-1][1],s)
    s=re.sub(r"‹/(\d+)›",lambda m:tags[int(m.group(1))-1][1],s)
    return re.sub(r"‹(\d+)›",lambda m:tags[int(m.group(1))-1][0],s)
T={}; MISS={}; USED=set()
if os.path.exists("i18n/en.tsv"):
    for l in open("i18n/en.tsv",encoding="utf-8"):
        if "\t" in l: k,v=l.rstrip("\n").split("\t",1); T[k]=v
def tr(s,where):
    m=re.match(r"(\s*)(.*?)(\s*)$",s,re.S); core=re.sub(r"\s+"," ",m.group(2)); p,tags=pack(core)
    if not need(p): return s
    k=h(p); USED.add(k)
    o=k+"@"+os.path.basename(where)
    if o in T: USED.add(o); return m.group(1)+unpack(T[o],tags)+m.group(3)
    if k not in T: MISS.setdefault(k,(p,where)); return s
    return m.group(1)+unpack(T[k],tags)+m.group(3)
INL={"strong","em","span","a","b","br","sub","sup","small","code","i","u"}
def html(s,where):
    out=[];run="";pos=0
    def flush():
        nonlocal run; out.append(tr(run,where) if run.strip() else run); run=""
    for m in re.finditer(r"<!--.*?-->|<!doctype[^>]*>|<(/?)(\w+)[^>]*>",s,re.S|re.I):
        run+=s[pos:m.start()]; pos=m.end(); t=(m.group(2) or "").lower()
        if t in INL: run+=m.group(0)
        else:
            flush(); out.append(re.sub(r'(aria-label|placeholder)="([^"]*)"',lambda a:a.group(1)+'="'+tr(a.group(2),where)+'"',m.group(0)))
    run+=s[pos:]; flush(); return "".join(out)
def js(s,where):
    out=[];i=0;n=len(s);prev=""
    while i<n:
        c=s[i]
        if s.startswith("/*",i): j=s.index("*/",i)+2; i=j; continue
        if s.startswith("//",i) and prev!=":":
            j=s.find("\n",i); j=n if j<0 else j; i=j; continue
        if c in"\"'":
            j=i+1
            while s[j]!=c: j+=2 if s[j]=="\\" else 1
            raw=s[i+1:j]; val=re.sub(r"\\u([0-9a-f]{4})",lambda m:chr(int(m.group(1),16)),raw).replace("\\"+c,c).replace('\\"','"').replace("\\n","⏎").replace("\\\\","\\")
            key=re.match(r"\s*:",s[j+1:j+4]) and False
            t=tr(val,where) if where!="G" else val
            if t!=val: t=t.replace("\\","\\\\").replace(c,"\\"+c).replace("⏎","\\n"); out.append(c+t+c)
            else: out.append(s[i:j+1])
            i=j+1; prev=c; continue
        if c=="/" and prev in "(,=:[!&|?{};\n" :
            j=i+1;cl=False
            while s[j]!="/" or cl:
                if s[j]=="\\": j+=1
                elif s[j]=="[": cl=True
                elif s[j]=="]": cl=False
                j+=1
            out.append(s[i:j+1]); i=j+1; prev="/"; continue
        out.append(c)
        if not c.isspace(): prev=c
        i+=1
    return "".join(out)
def page(s,where):
    parts=re.split(r"(<script>\n.*?</script>)",s,flags=re.S)
    r="".join(("<script>\n"+js(p[9:-9],where)+"</script>") if p.startswith("<script>\n") else html(p,where) for p in parts)
    return r.replace('<html lang="vi">','<html lang="en">')
FILES=["index.html"]+sorted(glob.glob("lessons/*.html"))+sorted(glob.glob("reference/*.html"))+sorted(glob.glob("assets/*.js"))
def main():
    ext="extract" in sys.argv; res={}
    for f in FILES:
        f=f.replace("\\","/"); s=open(f,encoding="utf-8").read(); res[f]=js(s,f) if f.endswith(".js") else page(s,f)
    if ext:
        with open("i18n/missing.txt","w",encoding="utf-8") as o:
            last=""
            for k,(p,w) in MISS.items():
                if w!=last: o.write("\n## %s\n"%w); last=w
                o.write(k+"\t"+p+"\n")
        print("thiếu",len(MISS),"câu,",sum(len(p) for p,_ in MISS.values()),"ký tự"); return
    shutil.rmtree("en",ignore_errors=True)
    for f,s in res.items():
        if f.endswith("widgets.js"): s=s.replace('.replace(".", ",")',"")
        if f.endswith(".html"): s=s.replace("manifest.webmanifest","manifest.webmanifest").replace('href="'+("" if f=="index.html" else "../")+'manifest','href="'+("../" if f=="index.html" else "../../")+'manifest').replace('assets/icon-',"@@icon-")
        s=re.sub(r'(\.\./)?@@icon-',lambda m:("../" if f=="index.html" else "../../")+"assets/icon-",s)
        os.makedirs(os.path.dirname("en/"+f) or "en",exist_ok=True); open("en/"+f,"w",encoding="utf-8",newline="\n").write(s)
    shutil.copy("assets/course.css","en/assets/course.css")
    # danh sách file cho chế độ offline
    base=[f.replace("\\","/") for f in FILES]+["assets/course.css"]; allf=["./"]+base+["en/"+f for f in base]+["manifest.webmanifest","assets/icon-192.png","assets/icon-512.png"]
    sw=open("sw.js",encoding="utf-8").read(); import json
    sw=re.sub(r"FILES = \[.*?\];",lambda m:"FILES = "+json.dumps(allf,indent=1)+";",sw,count=1,flags=re.S); open("sw.js","w",encoding="utf-8",newline="\n").write(sw)
    left=[(f,m) for f,s in res.items() for m in re.findall(r"[^\n]{0,30}"+VI.pattern+r"[^\n]{0,30}",re.sub(r"/\^[^\n]*","",s),re.I)]
    print("đã dựng en/:",len(res),"file; thiếu",len(MISS),"câu; khoá thừa",len(set(T)-USED),"; còn dấu tiếng Việt:",len(left)); [print("  ",f,m) for f,m in left[:15]]
sys.stdout.reconfigure(encoding="utf-8"); main()
