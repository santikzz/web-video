export const meta = { name: "todos" };

export default async function flow(h) {
  const page = () => h.page;
  const input = () => page().getByPlaceholder("What needs to be done?");

  await h.goto("#/");

  await h.scene("add", { title: "Add your tasks", say: "Type a task and press Enter to add it to your list." }, async () => {
    for (const task of ["Buy coffee", "Call the bank", "Book a table for Friday"]) {
      await h.type(input(), task, { delay: 55 });
      await h.press("Enter");
    }
  });

  await h.scene("done", { title: "Check them off", say: "Tap the circle next to a task when it is done." }, async () => {
    await h.tap(page().getByTestId("todo-item").nth(0).getByRole("checkbox"));
    await h.tap(page().getByTestId("todo-item").nth(1).getByRole("checkbox"));
  });

  await h.scene("filter", { title: "Filter the list", say: "Use the filters to see only active or completed tasks." }, async () => {
    await h.tap(page().getByRole("link", { name: "Active" }));
    await h.tap(page().getByRole("link", { name: "Completed" }));
    await h.tap(page().getByRole("link", { name: "All" }));
  });

  await h.scene("clear", { title: "Clear completed", say: "When you are ready, clear the completed tasks in one tap." }, async () => {
    await h.tap(page().getByRole("button", { name: "Clear completed" }));
  });
}
