from types import SimpleNamespace

from app.models.bria_remover import BRIARemover


class StubHfApi:
    def __init__(self, token=None):
        self.token = token

    def model_info(self, model_id, revision):
        return SimpleNamespace(gated="auto")


class StubModel:
    def to(self, device):
        self.device = device
        return self

    def eval(self):
        return self


def test_bria_uses_pinned_revision_and_env_token(monkeypatch):
    calls = {}

    def fake_from_pretrained(model_id, **kwargs):
        calls["model_id"] = model_id
        calls.update(kwargs)
        return StubModel()

    monkeypatch.setattr(
        "transformers.AutoModelForImageSegmentation.from_pretrained",
        fake_from_pretrained,
    )
    monkeypatch.setattr("huggingface_hub.HfApi", StubHfApi)
    monkeypatch.setenv("BRIA_MODEL_REVISION", "test-revision")
    monkeypatch.setenv("HF_TOKEN", "test-hf-token")

    remover = BRIARemover(device="cpu")

    assert remover.is_ready() is True
    assert calls["model_id"] == "briaai/RMBG-2.0"
    assert calls["revision"] == "test-revision"
    assert calls["trust_remote_code"] is True
    assert calls["token"] == "test-hf-token"
