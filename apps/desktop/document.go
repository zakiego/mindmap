package main

import (
	"encoding/json"
	"errors"
	"io"
)

const fileVersion = 1

var errNotMindmap = errors.New("not a mindmap file")

// readMap reads a .mindmap file and checks its envelope. The editor
// validates the tree itself when it parses the content.
func readMap(r io.Reader) (string, error) {
	b, err := io.ReadAll(r)
	if err != nil {
		return "", err
	}
	if err := checkEnvelope(b); err != nil {
		return "", err
	}
	return string(b), nil
}

func writeMap(w io.Writer, content string) error {
	_, err := io.WriteString(w, content)
	return err
}

func checkEnvelope(b []byte) error {
	var file struct {
		Version int             `json:"version"`
		Map     json.RawMessage `json:"map"`
	}
	if err := json.Unmarshal(b, &file); err != nil {
		return errNotMindmap
	}
	if file.Version != fileVersion || len(file.Map) == 0 || file.Map[0] != '{' {
		return errNotMindmap
	}
	return nil
}
