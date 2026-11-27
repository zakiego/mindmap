package main

import "github.com/egoist/mygo"

func appMenu(send func(cmd string)) *mygo.Menu {
	item := func(label, accelerator, cmd string) *mygo.MenuItem {
		return &mygo.MenuItem{
			Label:       label,
			Accelerator: accelerator,
			Click:       func(*mygo.MenuItem, *mygo.Window) { send(cmd) },
		}
	}
	return mygo.NewMenu([]*mygo.MenuItem{
		{Role: mygo.RoleAppMenu},
		{Role: mygo.RoleFileMenu},
		{Label: "Edit", Submenu: []*mygo.MenuItem{
			item("Undo", "CmdOrCtrl+Z", "undo"),
			item("Redo", "CmdOrCtrl+Shift+Z", "redo"),
			mygo.Separator(),
			{Role: mygo.RoleCut},
			{Role: mygo.RoleCopy},
			{Role: mygo.RolePaste},
			{Role: mygo.RoleSelectAll},
		}},
		{Label: "View", Submenu: []*mygo.MenuItem{
			item("Fit Map", "CmdOrCtrl+0", "fit"),
			item("Zoom In", "CmdOrCtrl+Plus", "zoomIn"),
			item("Zoom Out", "CmdOrCtrl+-", "zoomOut"),
			mygo.Separator(),
			{Role: mygo.RoleToggleFullScreen},
		}},
		{Role: mygo.RoleWindowMenu},
	})
}
