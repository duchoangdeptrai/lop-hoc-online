// Tính lại % tiến độ của một enrollment dựa trên danh sách tài liệu hiện tại của khóa học
const recalcProgress = (enrollment, course) => {
  const materialIds = new Set(course.materials.map((m) => String(m._id)));
  enrollment.completedMaterialIds = enrollment.completedMaterialIds.filter((id) =>
    materialIds.has(String(id))
  );

  const total = materialIds.size;
  enrollment.progressPercent =
    total > 0 ? Math.round((enrollment.completedMaterialIds.length / total) * 100) : 0;
  enrollment.status = total > 0 && enrollment.progressPercent === 100 ? 'completed' : 'active';
  return enrollment;
};

module.exports = { recalcProgress };
