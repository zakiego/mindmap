package main

import (
	"errors"
	"strings"
	"sync"
	"testing"
)

func TestReadMapAcceptsAVersionedMap(t *testing.T) {
	content := `{"version":1,"map":{"id":"m","title":"","rootId":"r","nodes":{}}}`
	got, err := readMap(strings.NewReader(content))
	if err != nil || got != content {
		t.Fatalf("readMap = %q, %v", got, err)
	}
}

func TestReadMapRejectsOtherFiles(t *testing.T) {
	for _, content := range []string{"", "not json", `{"version":2,"map":{}}`, `{"version":1}`, `{"version":1,"map":[]}`} {
		if _, err := readMap(strings.NewReader(content)); !errors.Is(err, errNotMindmap) {
			t.Errorf("readMap(%q) err = %v, want errNotMindmap", content, err)
		}
	}
}

func TestWriteMapWritesTheContent(t *testing.T) {
	var b strings.Builder
	if err := writeMap(&b, "{}"); err != nil || b.String() != "{}" {
		t.Fatalf("writeMap wrote %q, %v", b.String(), err)
	}
}

type fakeDocs struct {
	mu      sync.Mutex
	opened  []string
	news    int
	dialogs int
	active  int
	overlap bool
}

func (f *fakeDocs) enter() {
	f.mu.Lock()
	f.active++
	if f.active > 1 {
		f.overlap = true
	}
	f.mu.Unlock()
}

func (f *fakeDocs) leave() {
	f.mu.Lock()
	f.active--
	f.mu.Unlock()
}

func (f *fakeDocs) New()              { f.enter(); f.news++; f.leave() }
func (f *fakeDocs) OpenDialog() error { f.enter(); f.dialogs++; f.leave(); return nil }
func (f *fakeDocs) Open(path string) error {
	f.enter()
	defer f.leave()
	f.opened = append(f.opened, path)
	return nil
}

func TestRecentListsOnlyMapsNewestFirst(t *testing.T) {
	files := &Files{docs: &fakeDocs{}, recent: func() []string {
		return []string{"/a/Trip.mindmap", "/a/notes.md", "/b/Launch plan.MINDMAP"}
	}}
	got := files.Recent()
	if len(got) != 2 || got[0].Name != "Trip" || got[1].Name != "Launch plan" || got[1].Path != "/b/Launch plan.MINDMAP" {
		t.Fatalf("Recent = %+v", got)
	}
}

func TestRecentCapsTheList(t *testing.T) {
	paths := make([]string, 20)
	for i := range paths {
		paths[i] = "/maps/m" + string(rune('a'+i)) + ".mindmap"
	}
	files := &Files{docs: &fakeDocs{}, recent: func() []string { return paths }}
	if got := files.Recent(); len(got) != maxRecent {
		t.Fatalf("Recent returned %d files, want %d", len(got), maxRecent)
	}
}

func TestRecentIsEmptyNotNil(t *testing.T) {
	files := &Files{docs: &fakeDocs{}, recent: func() []string { return nil }}
	if got := files.Recent(); got == nil || len(got) != 0 {
		t.Fatalf("Recent = %#v, want an empty list", got)
	}
}

func TestOpenRejectsOtherFileTypes(t *testing.T) {
	docs := &fakeDocs{}
	files := &Files{docs: docs, recent: func() []string { return nil }}
	if err := files.Open("/a/notes.md"); !errors.Is(err, errWrongType) {
		t.Fatalf("Open err = %v, want errWrongType", err)
	}
	if err := files.Open("/a/Trip.mindmap"); err != nil {
		t.Fatal(err)
	}
	if len(docs.opened) != 1 || docs.opened[0] != "/a/Trip.mindmap" {
		t.Fatalf("opened %q", docs.opened)
	}
}

func TestNewAndOpenDialogReachTheDocuments(t *testing.T) {
	docs := &fakeDocs{}
	files := &Files{docs: docs, recent: func() []string { return nil }}
	files.New()
	if err := files.OpenDialog(); err != nil {
		t.Fatal(err)
	}
	if docs.news != 1 || docs.dialogs != 1 {
		t.Fatalf("news %d, dialogs %d", docs.news, docs.dialogs)
	}
}

func TestConcurrentCallsDontOverlap(t *testing.T) {
	docs := &fakeDocs{}
	files := &Files{docs: docs, recent: func() []string { return []string{"/a/x.mindmap"} }}
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(3)
		go func() { defer wg.Done(); _ = files.Open("/a/x.mindmap") }()
		go func() { defer wg.Done(); files.New() }()
		go func() { defer wg.Done(); _ = files.Recent() }()
	}
	wg.Wait()
	if docs.overlap {
		t.Fatal("two calls reached the documents at once")
	}
	if len(docs.opened) != 50 || docs.news != 50 {
		t.Fatalf("opened %d, news %d", len(docs.opened), docs.news)
	}
}
