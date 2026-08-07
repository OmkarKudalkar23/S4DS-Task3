# Hey, welcome to TaskMaster

So here's the deal. Our startup's junior dev team rushed out this task management API for a demo last week. Deadline was tight, manager was breathing down their necks, and honestly... nobody really thought about security. Like, at all.

The API works. Users can sign up, manage tasks, admins can manage users. But I'm pretty sure there are problems tucked in there. That's where you come in.

## What this thing does

It's a basic REST API for managing tasks. Three kinds of people use it:

- **Random visitors** — not logged in, shouldn't be able to do much
- **Users** — logged in, should only touch their own stuff
- **Admins** — logged in, can see and manage all users

Seems straightforward. But poke around. Read the code. Try things that shouldn't work. You'll find stuff.

## What you're doing

Dig through the codebase and find the security issues. There's roughly 8 of them baked in — some obvious, some not. For each one you find:

1. Give it a name
2. Point to exactly where it lives (file + line)
3. Explain what's wrong and why it matters
4. Tell me what an attacker could actually do with this
5. Fix it in the code

That's it. Find bugs, break things, fix things.

## How to start

```bash
npm install
npm start
```

Open up `http://localhost:3000` — Use curl, Postman, whatever you prefer.

An admin account is already set up:

- **Username:** `admin`
- **Password:** `admin123`

Log in, look around, then start your own accounts and see what you can get away with.

### Auth (no login needed)

| What     | Where                | Does               |
| -------- | -------------------- | ------------------ |
| Register | `POST /api/register` | Create an account  |
| Login    | `POST /api/login`    | Get your JWT token |

### Tasks (should need a token)

| What     | Where                   | Does                         |
| -------- | ----------------------- | ---------------------------- |
| List all | `GET /api/tasks`        | See every task in the system |
| Get one  | `GET /api/tasks/:id`    | Fetch a specific task        |
| Create   | `POST /api/tasks`       | Add a new task               |
| Update   | `PUT /api/tasks/:id`    | Edit a task                  |
| Delete   | `DELETE /api/tasks/:id` | Remove a task                |

### Admin stuff (should need admin role)

| What        | Where                         | Does              |
| ----------- | ----------------------------- | ----------------- |
| See users   | `GET /api/admin/users`        | List everyone     |
| Remove user | `DELETE /api/admin/users/:id` | Delete an account |

### Your profile (should need a token)

| What | Where         | Does                |
| ---- | ------------- | ------------------- |
| View | `GET /api/me` | See your profile    |
| Edit | `PUT /api/me` | Change your details |

The "should" in those table headers is doing a lot of heavy lifting. Trust nothing.

## Some ground rules

- Read the source code. Like, actually open the files and read them.
- Try weird things. Send requests without tokens. Change IDs. Tweak roles. See what falls out.
- There is no frontend so — curl or Postman will let you try things the UI won't.

---

Go break things.
