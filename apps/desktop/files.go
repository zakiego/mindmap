package main

import (
	"errors"
	"path/filepath"
	"strings"
	"sync"
)

const maxRecent = 8

var errWrongType = errors.New("only .mindmap files can be opened")

// opener is the part of mygo.Documents that Files needs, so tests can fake it.
type opener interface {
	New()
	Open(path string) error
	OpenDialog() error
}

// RecentFile is a map the user opened or saved lately.
type RecentFile struct {
	Path string `json:"path"`
	Name string `json:"name"`
}

// Files opens maps for the page's maps menu. Every bound call runs on its
// own goroutine, so mu keeps two opens from racing.
type Files struct {
	mu     sync.Mutex
	docs   opener
	recent func() []string
}

// Recent lists the maps opened or saved lately, newest first.
func (f *Files) Recent() []RecentFile {
	f.mu.Lock()
	defer f.mu.Unlock()
	files := []RecentFile{}
	for _, path := range f.recent() {
		if !strings.EqualFold(filepath.Ext(path), ".mindmap") {
			continue
		}
		files = append(files, RecentFile{Path: path, Name: strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))})
		if len(files) == maxRecent {
			break
		}
	}
	return files
}

// Open opens the map at path in its own window.
func (f *Files) Open(path string) error {
	if !strings.EqualFold(filepath.Ext(path), ".mindmap") {
		return errWrongType
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.docs.Open(path)
}

// OpenDialog asks which maps to open.
func (f *Files) OpenDialog() error {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.docs.OpenDialog()
}

// New opens an untitled map in a new window.
func (f *Files) New() {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.docs.New()
}
