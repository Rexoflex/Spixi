// revfix3 flow run: counts every call that changes something under FAULT_DIR and, at call number FAULT_AT, kills the process before it (a write: after
// its first half) or makes it fail. FAULT_MODE: count | kill | full (ENOSPC for every growing call from there on) | once (EACCES, one time or FAULT_LEN times) | held (EACCES from there on)
#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <unistd.h>
static __thread int in;
static int n, at = -2, len = 1, mode, all;
static const char *dir;
static char armed[4096];
static char tracked[65536];
static void init(void) {
  if (at != -2) return;
  dir = getenv("FAULT_DIR"); if (dir) snprintf(armed, sizeof armed, "%s.armed", dir); const char *a = getenv("FAULT_AT"), *m = getenv("FAULT_MODE");
  mode = !m ? 0 : !strcmp(m, "kill") ? 1 : !strcmp(m, "full") ? 2 : !strcmp(m, "once") ? 3 : !strcmp(m, "held") ? 4 : 0;
  all = mode == 2 || mode == 4; at = a ? atoi(a) : -1; if (getenv("FAULT_LEN")) len = atoi(getenv("FAULT_LEN"));
}
static int mine(const char *p) { init(); return dir && p && !strncmp(p, dir, strlen(dir)) && p[strlen(dir)] == '/' && !strstr(p, ".log") && access(armed, F_OK) == 0; }
static void die(void) { kill(getpid(), SIGKILL); for (;;) pause(); }
// 1 = this call fails now
static int hit(const char *what, const char *p, int grows) {
  int k = __sync_add_and_fetch(&n, 1);
  const char *lf = getenv("FAULT_LOG");
  if (lf) { FILE *f = fopen(lf, "a"); if (f) { fprintf(f, "%d %s %s\n", k, what, p ? p + strlen(dir) : ""); fclose(f); } }
  if (mode == 0 || at < 0) return 0;
  if (mode == 1) { if (k == at && strcmp(what, "write")) die(); return k == at; }
  if (mode == 2 && !grows) return 0;
  if (all ? k >= at : k >= at && k < at + len) { errno = mode == 2 ? ENOSPC : EACCES; return 1; }
  return 0;
}
#define REAL(t, name, ...) static t (*real)(__VA_ARGS__); if (!real) real = dlsym(RTLD_NEXT, #name)
static int openish(int (*real)(const char *, int, ...), const char *what, const char *p, int fl, int md) {
  int w = (fl & O_ACCMODE) != O_RDONLY || (fl & (O_CREAT | O_TRUNC));
  // Core opens a wallet for reading with read and write access: such an open changes nothing
  int changes = (fl & (O_CREAT | O_TRUNC)) != 0;
  if (!in && changes && mine(p)) { in = 1; int f = hit(what, p, 1); in = 0; if (f) return -1; }
  int fd = real(p, fl, md);
  if (fd >= 0 && fd < 65536) tracked[fd] = !in && w && mine(p);
  return fd;
}
int open(const char *p, int fl, ...) { va_list a; va_start(a, fl); int md = va_arg(a, int); va_end(a); REAL(int, open, const char *, int, ...); return openish(real, "open", p, fl, md); }
int open64(const char *p, int fl, ...) { va_list a; va_start(a, fl); int md = va_arg(a, int); va_end(a); REAL(int, open64, const char *, int, ...); return openish(real, "open", p, fl, md); }
static ssize_t wr(int fd, size_t c, ssize_t (*go)(size_t, void *), void *u) {
  if (!in && fd >= 0 && fd < 65536 && tracked[fd]) { in = 1; int f = hit("write", 0, 1); in = 0; if (f) { if (mode == 1) { go(c / 2, u); die(); } return -1; } }
  return go(c, u);
}
struct w { int fd; const void *b; off_t o; };
static ssize_t g1(size_t c, void *u) { struct w *x = u; REAL(ssize_t, write, int, const void *, size_t); return real(x->fd, x->b, c); }
static ssize_t g2(size_t c, void *u) { struct w *x = u; REAL(ssize_t, pwrite64, int, const void *, size_t, off_t); return real(x->fd, x->b, c, x->o); }
ssize_t write(int fd, const void *b, size_t c) { struct w x = { fd, b, 0 }; return wr(fd, c, g1, &x); }
ssize_t pwrite(int fd, const void *b, size_t c, off_t o) { struct w x = { fd, b, o }; return wr(fd, c, g2, &x); }
ssize_t pwrite64(int fd, const void *b, size_t c, off_t o) { struct w x = { fd, b, o }; return wr(fd, c, g2, &x); }
struct s { int o, i; off_t *off; };
static ssize_t g3(size_t c, void *u) { struct s *x = u; REAL(ssize_t, sendfile, int, int, off_t *, size_t); return real(x->o, x->i, x->off, c); }
ssize_t sendfile(int o, int i, off_t *off, size_t c) { struct s x = { o, i, off }; return wr(o, c, g3, &x); }
ssize_t sendfile64(int o, int i, off_t *off, size_t c) { struct s x = { o, i, off }; return wr(o, c, g3, &x); }
ssize_t copy_file_range(int i, off64_t *a, int o, off64_t *b, size_t c, unsigned f) { errno = ENOSYS; return -1; }
int close(int fd) { REAL(int, close, int); if (fd >= 0 && fd < 65536) tracked[fd] = 0; return real(fd); }
// FAULT_HOLD: files (a:b, relative) that another program holds as on Windows: neither the file nor a folder above it can be moved, and nothing goes over it
static int held(const char *a) {
  const char *h = getenv("FAULT_HOLD"); if (!h || !mine(a)) return 0;
  char list[1024], p[4600]; snprintf(list, sizeof list, "%s", h); size_t l = strlen(a);
  for (char *s, *t = strtok_r(list, ":", &s); t; t = strtok_r(0, ":", &s)) { snprintf(p, sizeof p, "%s/%s", dir, t); if (!strncmp(p, a, l) && (!p[l] || p[l] == '/') && access(p, F_OK) == 0) { errno = EACCES; return 1; } }
  return 0;
}
// .NET goes on after a rename that failed: a link, then a copy and an unlink of the source. The same move, so refused too
static char refused[4096];
static int barred(const char *a) { if (in || !(held(a) || (refused[0] && !strcmp(a, refused)))) return 0; errno = EACCES; return 1; }
#define ONE(name, grows) int name(const char *p) { REAL(int, name, const char *); if (!in && mine(p)) { in = 1; int f = hit(#name, p, grows); in = 0; if (f) return -1; } return real(p); }
ONE(rmdir, 0)
int unlink(const char *p) { if (barred(p)) return -1; REAL(int, unlink, const char *); if (!in && mine(p)) { in = 1; int f = hit("unlink", p, 0); in = 0; if (f) return -1; } return real(p); }
int mkdir(const char *p, mode_t m) { REAL(int, mkdir, const char *, mode_t); if (!in && mine(p)) { in = 1; int f = hit("mkdir", p, 1); in = 0; if (f) return -1; } return real(p, m); }
int rename(const char *a, const char *b) { if (!in && (held(a) || held(b))) return -1; REAL(int, rename, const char *, const char *); if (!in && mine(b)) { in = 1; int f = hit("rename", b, 0); in = 0; if (f) { snprintf(refused, sizeof refused, "%s", a); return -1; } refused[0] = 0; } return real(a, b); }
int link(const char *a, const char *b) { if (barred(a)) return -1; REAL(int, link, const char *, const char *); if (!in && mine(b)) { in = 1; int f = hit("link", b, 1); in = 0; if (f) return -1; } return real(a, b); }
