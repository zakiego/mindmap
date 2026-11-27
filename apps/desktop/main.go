package main

import (
	"log"

	"github.com/egoist/mygo"
)

// Command sends a menu command, like "undo" or "fit", to the page of the
// focused window.
var Command = mygo.NewEvent[string]("command")

type documents struct{ ds *mygo.Documents[string] }

func (d documents) New() { d.ds.New() }

func (d documents) Open(path string) error {
	_, err := d.ds.Open(path)
	return err
}

func (d documents) OpenDialog() error {
	_, err := d.ds.OpenDialog()
	if err == mygo.ErrCanceled {
		return nil
	}
	return err
}

func main() {
	ds := mygo.NewDocuments(mygo.DocumentsOptions[string]{
		Types: []mygo.DocumentType{{Name: "Mindmap", Extensions: []string{"mindmap"}}},
		Read:  readMap,
		Write: writeMap,
		Equal: func(a, b string) bool { return a == b },
		Window: func(doc *mygo.Document[string]) *mygo.Window {
			return mygo.NewWindow(mygo.WindowOptions{
				Width:           1200,
				Height:          800,
				MinWidth:        480,
				MinHeight:       360,
				BackgroundColor: "light-dark(#fbfbfb, #030303)",
				StateKey:        "map",
				URL:             "/",
			})
		},
	})
	mygo.BindAs("MapDocument", ds.Service())
	mygo.Bind(&Files{docs: documents{ds}, recent: mygo.App.RecentDocuments})

	mygo.App.WhenReady(func() {
		mygo.App.SetMenu(appMenu(func(cmd string) {
			if win := mygo.FocusedWindow(); win != nil {
				_ = Command.Emit(win, cmd)
			}
		}))
	})
	if err := mygo.App.Run(); err != nil {
		log.Fatal(err)
	}
}
