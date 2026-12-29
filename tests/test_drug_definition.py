import unittest

from app.services.ai.rag import is_definition, short_definition


class DefinitionTest(unittest.TestCase):
    def test_intent(self):
        for text in ["thuoc   la gi?", " la thuoc gi", " la loai thuoc gi?"]:
            self.assertTrue(is_definition(text))
        for text in ["cong dung la gi?", "tac dung phu la gi", "bao quan", ""]:
            self.assertFalse(is_definition(text))

    def test_exact_sentence(self):
        first = "Paracetamol được dùng rộng rãi trong điều trị các chứng đau và sốt từ nhẹ đến vừa."
        row = dict(topic="usage", part="1", content="PARACETAMOL – Công dụng\n" + first + " Đau ...")
        self.assertEqual(short_definition("PARACETAMOL", [row]), (first, row))

    def test_class_wins_and_is_cited(self):
        usage = dict(topic="usage", part=1, content="Điều trị đau.")
        identity = dict(topic="identity", part=1, content="Loại thuốc: Thuốc chống viêm không steroid.")
        self.assertEqual(short_definition("IBUPROFEN", [usage, identity]),
                         ("Ibuprofen là thuốc chống viêm không steroid.", identity))

    def test_no_partial_sentence(self):
        for part, text in [(2, "Điều trị đau."), (1, "Điều trị đau khi"),
                           (1, "Điều trị đau khi " + "a" * 220 + ".")]:
            self.assertIsNone(short_definition("X", [dict(topic="usage", part=part, content=text)]))

    def test_qualified_indication(self):
        row = dict(topic="usage", part=1, content="Bệnh X ở người lớn (điều trị ngắn ngày). Bệnh Y.")
        self.assertEqual(short_definition("Mẫu", [row])[0],
                         "Mẫu có chỉ định sau: Bệnh X ở người lớn (điều trị ngắn ngày).")


if __name__ == "__main__":
    unittest.main()
