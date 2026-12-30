import { expect, fromDatabase, login, registerStudent, test } from "./helpers";

test("the student reads, in Arabic, that a document was rejected and that the program was changed", async ({ page, request }) => {
  const student = await registerStudent(request);
  const userId = fromDatabase<number>(`App\\Models\\User::where('email', '${student.email}')->value('id')`);

  // Seeded programs only: the program factory adds a faculty with a real faculty's name, which other specs click.
  fromDatabase(
    `(function () { $type = App\\Models\\DocumentType::query()->firstOrCreate(['name' => 'medical_report'], ['display_name' => ['en' => 'Medical Report', 'ar' => 'تقرير طبي'], 'is_required' => false]);
      $doc = App\\Models\\Document::factory()->create(['user_id' => ${userId}, 'document_type_id' => $type->id, 'status' => 'rejected', 'review_notes' => 'الصورة غير واضحة']);
      app(App\\Services\\ApplicationNotificationService::class)->notifyDocumentRejected($doc);
      $application = App\\Models\\Application::factory()->create(['user_id' => ${userId}, 'program_id' => App\\Models\\Program::query()->value('id')]);
      $new = App\\Models\\Program::query()->whereKeyNot($application->program_id)->firstOrFail();
      app(App\\Services\\ApplicationNotificationService::class)->notifyProgramChanged($application, $application->program, $new);
      return true; })()`,
  );

  await login(page, student.email);
  await page.goto("/ar/notifications");

  await expect(page.getByText("رُفض مستندك «تقرير طبي». السبب: الصورة غير واضحة")).toBeVisible();
  await expect(page.getByText(/تغيّر البرنامج في طلبك من «.+» إلى «.+»/)).toBeVisible();
  await expect(page.getByText(/was rejected|was changed/)).toHaveCount(0);
});
